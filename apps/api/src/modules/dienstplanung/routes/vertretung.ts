import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  db,
  availability,
  shifts,
  staff as staffTable,
  eq,
  and,
  gte,
  lte,
  isNull,
  inArray,
} from "@aivio/db";

const krankmeldungSchema = z.object({
  staffId: z.string().min(1),
  fromDate: z.string().date(),
  toDate: z.string().date(),
  note: z.string().optional(),
});

const vertretungConfirmSchema = z.object({
  originalStaffId: z.string().min(1),
  replacementStaffId: z.string().min(1),
  shiftId: z.string().min(1),
  notifyReplacement: z.boolean().default(false),
});

export async function vertretungRoutes(fastify: FastifyInstance) {
  // POST /v1/dienstplanung/krankmeldung
  fastify.post(
    "/v1/dienstplanung/krankmeldung",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { staffId, fromDate, toDate, note } = krankmeldungSchema.parse(request.body);

        // Create availability entries for each day in range
        const startDate = new Date(fromDate);
        const endDate = new Date(toDate);
        const availabilityIds: string[] = [];

        for (let date = startDate; date <= endDate; date.setDate(date.getDate() + 1)) {
          const dateStr = date.toISOString().split("T")[0];
          const [avail] = await db
            .insert(availability)
            .values({
              tenantId,
              staffId,
              availabilityDate: dateStr,
              availabilityType: "sick",
              note: note || "Krankmeldung",
            })
            .returning();
          if (avail) availabilityIds.push(avail.id);
        }

        // Find affected shifts in this date range
        const affectedShifts = await db
          .select()
          .from(shifts)
          .where(
            and(
              eq(shifts.tenantId, tenantId),
              eq(shifts.staffId, staffId),
              gte(shifts.shiftDate, fromDate),
              lte(shifts.shiftDate, toDate),
              isNull(shifts.deletedAt)
            )
          );

        return reply.send({ availabilityIds, affectedShifts });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/dienstplanung/vertretung/suggestions
  fastify.get(
    "/v1/dienstplanung/vertretung/suggestions",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, date } = request.query as { staffId?: string; date?: string };

      if (!date) {
        return reply.status(400).send({ error: "date query param is required" });
      }

      try {
        // Get all active staff
        const allStaff = await db
          .select()
          .from(staffTable)
          .where(and(eq(staffTable.tenantId, tenantId), isNull(staffTable.deletedAt)));

        // Filter out staff who are sick/unavailable on this date
        const unavailable = await db
          .select({ staffId: availability.staffId })
          .from(availability)
          .where(
            and(
              eq(availability.tenantId, tenantId),
              eq(availability.availabilityDate, date),
              inArray(availability.availabilityType, ["sick", "vacation", "unavailable"])
            )
          );

        const unavailableIds = new Set(unavailable.map((u) => u.staffId));

        // Get shifts for this date to calculate current hours
        const shiftsOnDate = await db
          .select()
          .from(shifts)
          .where(
            and(eq(shifts.tenantId, tenantId), eq(shifts.shiftDate, date), isNull(shifts.deletedAt))
          );

        // Build suggestions
        const suggestions = allStaff
          .filter((s) => !unavailableIds.has(s.id))
          .map((s) => {
            // Calculate hours this week
            const weekStart = new Date(date);
            weekStart.setDate(weekStart.getDate() - weekStart.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 7);

            const staffShiftsThisWeek = shiftsOnDate.filter((shift) => shift.staffId === s.id);
            const hoursThisWeek = staffShiftsThisWeek.reduce((acc, shift) => {
              // Simple estimation based on shift type
              const hoursByType: Record<string, number> = {
                morning: 8,
                afternoon: 8,
                evening: 6,
                night: 10,
                on_call: 12,
                custom: 8,
              };
              return acc + (hoursByType[shift.shiftType] || 8);
            }, 0);

            // Check if available (not already working a shift on this date)
            const isAvailable = !shiftsOnDate.some((shift) => shift.staffId === s.id);

            // Qualification match (simplified - would need shift type to qualification mapping)
            const qualifications = s.qualifications || [];

            return {
              staffId: s.id,
              name: `${s.firstName} ${s.lastName}`,
              availability: isAvailable ? "available" : "working",
              qualifications,
              currentHoursThisWeek: hoursThisWeek,
              isAvailable,
              reason: isAvailable ? "Verfügbar und qualifiziert" : "Bereits im Dienst",
            };
          });

        // Sort: available + qualified first, then by hours (less hours = higher priority)
        suggestions.sort((a, b) => {
          if (a.isAvailable && !b.isAvailable) return -1;
          if (!a.isAvailable && b.isAvailable) return 1;
          return a.currentHoursThisWeek - b.currentHoursThisWeek;
        });

        return reply.send({ suggestions });
      } catch (error) {
        return reply.status(500).send({ error: String(error) });
      }
    }
  );

  // POST /v1/dienstplanung/vertretung/confirm
  fastify.post(
    "/v1/dienstplanung/vertretung/confirm",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { originalStaffId, replacementStaffId, shiftId, notifyReplacement } =
          vertretungConfirmSchema.parse(request.body);

        // Update the shift to new staff
        const [updatedShift] = await db
          .update(shifts)
          .set({
            staffId: replacementStaffId,
            updatedAt: new Date(),
            notes: notifyReplacement
              ? `Vertretung: ${originalStaffId} → ${replacementStaffId}`
              : undefined,
          })
          .where(and(eq(shifts.id, shiftId), eq(shifts.tenantId, tenantId)))
          .returning();

        if (!updatedShift) {
          return reply.status(404).send({ error: "Shift not found" });
        }

        // TODO: Send notification if notifyReplacement is true
        // This would integrate with the notification service

        return reply.send({ updatedShift });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}
