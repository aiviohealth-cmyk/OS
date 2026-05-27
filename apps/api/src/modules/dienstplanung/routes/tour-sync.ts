import { and, db, eq, gte, isNull, lte, shifts, staff, tours } from "@aivio/db";
// @ts-nocheck
import type { FastifyInstance } from "fastify";

export async function tourSyncRoutes(fastify: FastifyInstance) {
  // GET /v1/dienstplan/:jahr/:monat/tour-sync-status
  fastify.get(
    "/v1/dienstplan/:jahr/:monat/tour-sync-status",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { jahr, monat } = request.params as { jahr: string; monat: string };
      const year = Number(jahr);
      const month = Number(monat);
      if (Number.isNaN(year) || Number.isNaN(month) || month < 1 || month > 12) {
        return reply.status(400).send({ error: "Invalid jahr/monat" });
      }

      const dateFrom = `${year}-${String(month).padStart(2, "0")}-01`;
      const lastDay = new Date(Date.UTC(year, month, 0)).getDate();
      const dateTo = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

      const [monthShifts, activeStaff] = await Promise.all([
        db
          .select()
          .from(shifts)
          .where(
            and(
              eq(shifts.tenantId, tenantId),
              gte(shifts.shiftDate, dateFrom),
              lte(shifts.shiftDate, dateTo),
              isNull(shifts.deletedAt)
            )
          ),
        db
          .select()
          .from(staff)
          .where(
            and(eq(staff.tenantId, tenantId), eq(staff.status, "active"), isNull(staff.deletedAt))
          ),
      ]);

      const totalShifts = monthShifts.length;
      const tourBound = monthShifts.filter((s) => s.tourId != null).length;
      const withoutTour = totalShifts - tourBound;

      // Map tourId -> tourName for quick lookup (from shift.tourName if set)
      const staffMap = new Map(activeStaff.map((s) => [s.id, s]));

      // Per staff: latest shift tourId/tourName
      const perStaffMap = new Map<string, { hasTourLink: boolean; tourName?: string }>();
      for (const s of monthShifts) {
        const existing = perStaffMap.get(s.staffId);
        if (!existing || (s.tourId && !existing.hasTourLink)) {
          perStaffMap.set(s.staffId, {
            hasTourLink: s.tourId != null,
            tourName: s.tourName ?? undefined,
          });
        }
      }

      const perStaff = activeStaff.map((member) => {
        const info = perStaffMap.get(member.id);
        return {
          staffId: member.id,
          staffName: `${member.firstName} ${member.lastName}`,
          hasTourLink: info?.hasTourLink ?? false,
          ...(info?.tourName ? { tourName: info.tourName } : {}),
        };
      });

      return reply.send({
        totalShifts,
        tourBound,
        withoutTour,
        perStaff,
      });
    }
  );
}
