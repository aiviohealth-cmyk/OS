import { and, db, eq, gte, isNull, lte, shifts, staff } from "@aivio/db";
// @ts-nocheck
import type { FastifyInstance } from "fastify";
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

type Ampel = "grün" | "gelb" | "rot";

function calcAmpel(istHours: number, sollHours: number, konflikt: boolean): Ampel {
  if (konflikt) return "rot";
  if (sollHours === 0) return istHours > 0 ? "grün" : "gelb";
  const ratio = istHours / sollHours;
  if (ratio >= 0.95 && istHours <= sollHours * 1.05) return "grün";
  if (istHours > sollHours * 1.05) return "rot"; // Überstunden
  if (ratio >= 0.7) return "gelb";
  return "rot";
}

export async function sollIstSummaryRoutes(fastify: FastifyInstance) {
  // GET /v1/dienstplan/:jahr/:monat/soll-ist-summary
  fastify.get(
    "/v1/dienstplan/:jahr/:monat/soll-ist-summary",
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

      const [activeStaff, monthShifts] = await Promise.all([
        db
          .select()
          .from(staff)
          .where(
            and(eq(staff.tenantId, tenantId), eq(staff.status, "active"), isNull(staff.deletedAt))
          ),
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
      ]);

      const weeks = weeksInMonth(year, month);

      // Group shifts by staff
      const istByStaff = new Map<string, number>();
      for (const s of monthShifts) {
        const h = shiftDurationHours(s.startTime, s.endTime);
        istByStaff.set(s.staffId, (istByStaff.get(s.staffId) ?? 0) + h);
      }

      // Detect conflicts per staff
      const shiftSlots = monthShifts.map((s) => ({
        id: s.id,
        staffId: s.staffId,
        shiftDate: s.shiftDate,
        startTime: s.startTime,
        endTime: s.endTime,
        shiftType: s.shiftType,
      }));
      const conflicts = detectConflicts(shiftSlots, []);
      const conflictsByStaff = new Map<string, string>();
      for (const c of conflicts) {
        if (!conflictsByStaff.has(c.staffId)) {
          conflictsByStaff.set(c.staffId, c.message);
        }
      }

      const entries = activeStaff.map((member) => {
        const soll = Math.round(Number(member.weeklyHours ?? 0) * weeks * 10) / 10;
        const ist = Math.round((istByStaff.get(member.id) ?? 0) * 10) / 10;
        const delta = Math.round((ist - soll) * 10) / 10;
        const konfliktReason = conflictsByStaff.get(member.id);
        const konflikt = !!konfliktReason;
        const ampel = calcAmpel(ist, soll, konflikt);

        return {
          staffId: member.id,
          staffName: `${member.firstName} ${member.lastName}`,
          sollHours: soll,
          istHours: ist,
          deltaHours: delta,
          ampel,
          konflikt,
          ...(konfliktReason ? { konfliktReason } : {}),
        };
      });

      return reply.send({ entries });
    }
  );
}
