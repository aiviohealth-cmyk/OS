// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { db, staff, shifts, eq, and, isNull, gte, lte } from "@aivio/db";

function workingDaysInMonth(year: number, month: number): number {
  const days = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = 1; d <= days; d++) {
    const dow = new Date(year, month - 1, d).getDay();
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
}

function shiftDurationHours(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  let mins = (eh ?? 0) * 60 + (em ?? 0) - ((sh ?? 0) * 60 + (sm ?? 0));
  if (mins < 0) mins += 24 * 60;
  return mins / 60;
}

function calcStatus(soll: number, ist: number): "green" | "yellow" | "red" {
  if (soll === 0) return "green";
  const pct = Math.abs((ist - soll) / soll) * 100;
  if (pct <= 5) return "green";
  if (pct <= 15) return "yellow";
  return "red";
}

export async function sollIstRoutes(fastify: FastifyInstance) {
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/dienstplanung/soll-ist",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const year = Number(request.query.year);
      const month = Number(request.query.month);
      if (!year || !month || month < 1 || month > 12) {
        return reply
          .status(400)
          .send({ error: "year and month query params required" });
      }

      const dateFrom = `${year}-${String(month).padStart(2, "0")}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const dateTo = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

      const [activeStaff, monthShifts] = await Promise.all([
        db
          .select()
          .from(staff)
          .where(
            and(
              eq(staff.tenantId, tenantId),
              eq(staff.status, "active"),
              isNull(staff.deletedAt),
            ),
          ),
        db
          .select()
          .from(shifts)
          .where(
            and(
              eq(shifts.tenantId, tenantId),
              gte(shifts.shiftDate, dateFrom),
              lte(shifts.shiftDate, dateTo),
              isNull(shifts.deletedAt),
            ),
          ),
      ]);

      const wDays = workingDaysInMonth(year, month);

      // Build IST-hours per staff from published|confirmed shifts
      const istMap = new Map<string, number>();
      for (const s of monthShifts) {
        if (s.status !== "published" && s.status !== "confirmed") continue;
        const prev = istMap.get(s.staffId) ?? 0;
        istMap.set(
          s.staffId,
          prev + shiftDurationHours(s.startTime, s.endTime),
        );
      }

      const entries = activeStaff.map((m) => {
        const weeklyHours = Number(m.weeklyHours ?? 0);
        const sollHours = weeklyHours * (wDays / 5);
        const istHours = istMap.get(m.id) ?? 0;
        const deltaHours = istHours - sollHours;
        return {
          staffId: m.id,
          name: `${m.firstName} ${m.lastName.charAt(0)}.`,
          sollHours: Math.round(sollHours * 10) / 10,
          istHours: Math.round(istHours * 10) / 10,
          deltaHours: Math.round(deltaHours * 10) / 10,
          status: calcStatus(sollHours, istHours),
        };
      });

      return reply.send({ year, month, workingDays: wDays, entries });
    },
  );
}
