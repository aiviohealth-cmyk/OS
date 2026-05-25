// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { db, shifts, availability, staff, eq, and, isNull, gte, lte } from "@aivio/db";
import { detectConflicts } from "../services/conflict-detector.js";

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function shiftDurationHours(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);
  if (end <= start) end += 24 * 60;
  return (end - start) / 60;
}

function weeksInMonth(year: number, month: number): number {
  const days = new Date(Date.UTC(year, month, 0)).getDate();
  return days / 7;
}

export async function kpiRoutes(fastify: FastifyInstance) {
  // GET /v1/dienstplan/:jahr/:monat/kpi
  fastify.get(
    "/v1/dienstplan/:jahr/:monat/kpi",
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

      const [monthShifts, monthAvail, activeStaff] = await Promise.all([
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
          .from(availability)
          .where(
            and(
              eq(availability.tenantId, tenantId),
              gte(availability.availabilityDate, dateFrom),
              lte(availability.availabilityDate, dateTo)
            )
          ),
        db
          .select()
          .from(staff)
          .where(
            and(eq(staff.tenantId, tenantId), eq(staff.status, "active"), isNull(staff.deletedAt))
          ),
      ]);

      // Open shifts: those with status 'draft' (unplanned/unconfirmed)
      const openShifts = monthShifts.filter((s) => s.status === "draft").length;

      // Detect conflicts
      const shiftSlots = monthShifts.map((s) => ({
        id: s.id,
        staffId: s.staffId,
        shiftDate: s.shiftDate,
        startTime: s.startTime,
        endTime: s.endTime,
        shiftType: s.shiftType,
      }));
      const availRecords = monthAvail.map((a) => ({
        staffId: a.staffId,
        availabilityDate: a.availabilityDate,
        availabilityType: a.availabilityType,
        startTime: a.startTime,
        endTime: a.endTime,
      }));
      const conflicts = detectConflicts(shiftSlots, availRecords);
      const konflikte = conflicts.length;

      // IST hours: sum of all shift durations
      let istHours = 0;
      for (const s of monthShifts) {
        istHours += shiftDurationHours(s.startTime, s.endTime);
      }
      istHours = Math.round(istHours * 10) / 10;

      // SOLL hours: sum of weeklyHours * weeks for all active staff
      const weeks = weeksInMonth(year, month);
      let sollHours = 0;
      for (const member of activeStaff) {
        sollHours += Number(member.weeklyHours ?? 0) * weeks;
      }
      sollHours = Math.round(sollHours * 10) / 10;

      // Auslastung: avg IST/SOLL per staff member
      let auslastungPct = 0;
      if (activeStaff.length > 0 && sollHours > 0) {
        auslastungPct = Math.round((istHours / sollHours) * 100 * 10) / 10;
      }

      return reply.send({
        openShifts,
        auslastungPct,
        konflikte,
        istHours,
        sollHours,
        deltaHours: Math.round((istHours - sollHours) * 10) / 10,
      });
    }
  );
}
