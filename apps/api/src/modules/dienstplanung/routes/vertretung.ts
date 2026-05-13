import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  db,
  availability,
  shifts as shiftsTable,
  staff as staffTable,
  eq,
  and,
  gte,
  lte,
  inArray,
  not,
  desc,
} from "@aivio/db";
import { ShiftsService } from "../services/shifts.js";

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
        const data = krankmeldungSchema.parse(request.body);
        const { staffId, fromDate, toDate, note } = data;

        if (new Date(fromDate) > new Date(toDate)) {
          return reply.status(400).send({ error: "fromDate must be before toDate" });
        }

        const affectedShifts = await db
          .select()
          .from(shiftsTable)
          .where(
            and(
              eq(shiftsTable.tenantId, tenantId),
              eq(shiftsTable.staffId, staffId),
              gte(shiftsTable.shiftDate, fromDate),
              lte(shiftsTable.shiftDate, toDate),
              not(eq(shiftsTable.status, "cancelled"))
            )
          );

        const datesToCreate: string[] = [];
        const currentDate = new Date(fromDate);
        const endDate = new Date(toDate);
        while (currentDate <= endDate) {
          datesToCreate.push(currentDate.toISOString().split("T")[0]);
          currentDate.setDate(currentDate.getDate() + 1);
        }

        const availabilityEntries = datesToCreate.map((date) => ({
          tenantId,
          staffId,
          availabilityDate: date,
          availabilityType: "sick" as const,
          note: note || "Krankmeldung",
        }));

        if (availabilityEntries.length > 0) {
          await db.insert(availability).values(availabilityEntries).onConflictDoNothing();
        }

        return reply.status(201).send({
          availabilityIds: availabilityEntries.map((_, idx) => String(idx)),
          affectedShifts,
        });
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

      const { staffId, date, shiftType } = request.query as Record<string, string>;

      if (!date) {
        return reply.status(400).send({ error: "date query parameter required" });
      }

      const allStaff = await db
        .select()
        .from(staffTable)
        .where(and(eq(staffTable.tenantId, tenantId), eq(staffTable.status, "active")));

      const unavailableStaff = await db
        .select({ staffId: availability.staffId })
        .from(availability)
        .where(
          and(
            eq(availability.tenantId, tenantId),
            eq(availability.availabilityDate, date),
            inArray(availability.availabilityType, ["unavailable", "vacation", "sick"])
          )
        );

      const unavailableIds = new Set(unavailableStaff.map((s) => s.staffId));

      const existingShifts = await db
        .select({ staffId: shiftsTable.staffId, id: shiftsTable.id })
        .from(shiftsTable)
        .where(
          and(
            eq(shiftsTable.tenantId, tenantId),
            eq(shiftsTable.shiftDate, date),
            not(eq(shiftsTable.status, "cancelled"))
          )
        );

      const staffWithShiftsOnDate = new Set(existingShifts.map((s) => s.staffId));

      const suggestions = [];
      for (const member of allStaff) {
        if (unavailableIds.has(member.id)) continue;
        if (member.id === staffId) continue;

        const weeklyHours = await calculateWeeklyHours(tenantId, member.id, date);
        const hasQualification = !shiftType || member.qualifications?.includes(shiftType);
        const hasShiftOnDate = staffWithShiftsOnDate.has(member.id);

        suggestions.push({
          staffId: member.id,
          name: `${member.firstName} ${member.lastName}`,
          availability: member.availability,
          qualifications: member.qualifications || [],
          currentHoursThisWeek: weeklyHours,
          isAvailable: !hasShiftOnDate,
          hasQualification,
          reason: hasShiftOnDate
            ? "Bereits geplant"
            : hasQualification
              ? "Verfügbar"
              : "Verfügbar (andere Qualifikation)",
        });
      }

      suggestions.sort((a, b) => {
        if (a.isAvailable !== b.isAvailable) {
          return a.isAvailable ? -1 : 1;
        }
        if (a.hasQualification !== b.hasQualification) {
          return a.hasQualification ? -1 : 1;
        }
        return (a.currentHoursThisWeek || 0) - (b.currentHoursThisWeek || 0);
      });

      return reply.send({ suggestions });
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
        const data = vertretungConfirmSchema.parse(request.body);
        const { originalStaffId, replacementStaffId, shiftId, notifyReplacement } = data;

        const shift = await db
          .select()
          .from(shiftsTable)
          .where(and(eq(shiftsTable.id, shiftId), eq(shiftsTable.tenantId, tenantId)))
          .limit(1);

        if (shift.length === 0) {
          return reply.status(404).send({ error: "Shift not found" });
        }

        const updatedShifts = await db
          .update(shiftsTable)
          .set({ staffId: replacementStaffId })
          .where(eq(shiftsTable.id, shiftId))
          .returning();

        return reply.send({ updatedShift: updatedShifts[0] });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}

async function calculateWeeklyHours(
  tenantId: string,
  staffId: string,
  date: string
): Promise<number> {
  const dateObj = new Date(date);
  const dayOfWeek = dateObj.getDay();
  const diff = dateObj.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(dateObj.setDate(diff));
  const sunday = new Date(dateObj.setDate(diff + 6));

  const mondayStr = monday.toISOString().split("T")[0];
  const sundayStr = sunday.toISOString().split("T")[0];

  const shifts = await db
    .select()
    .from(shiftsTable)
    .where(
      and(
        eq(shiftsTable.tenantId, tenantId),
        eq(shiftsTable.staffId, staffId),
        gte(shiftsTable.shiftDate, mondayStr),
        lte(shiftsTable.shiftDate, sundayStr),
        not(eq(shiftsTable.status, "cancelled"))
      )
    );

  let totalHours = 0;
  for (const shift of shifts) {
    const start = shift.startTime;
    const end = shift.endTime;
    const startParts = start.split(":").map(Number);
    const endParts = end.split(":").map(Number);
    const startMinutes = startParts[0] * 60 + startParts[1];
    const endMinutes = endParts[0] * 60 + endParts[1];
    const duration = endMinutes - startMinutes;
    totalHours += duration > 0 ? duration / 60 : 0;
  }

  return totalHours;
}
