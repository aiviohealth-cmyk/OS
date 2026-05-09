// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  leistungsplaene,
  leistungsplanPositionen,
  planEinsaetze,
} from "@aivio/db";
import { db } from "@aivio/db";
import { and, eq, isNull } from "@aivio/db";

const generateEinsaetzeSchema = z.object({
  startDate: z.string().date(),
  endDate: z.string().date(),
});

function isDayMatch(
  frequenzTyp: string,
  dayOfWeek: number, // 0=Sun, 1=Mon...6=Sat
): boolean {
  switch (frequenzTyp) {
    case "taeglich":
      return true;
    case "3x_woechentlich":
      return [1, 3, 5].includes(dayOfWeek); // Mon, Wed, Fri
    case "woechentlich":
      return dayOfWeek === 1; // Monday
    case "nach_bedarf":
      return false;
    default:
      return false;
  }
}

export async function planEinsaetzeRoutes(fastify: FastifyInstance) {
  // POST /v1/leistungsplaene/:id/generate-einsaetze
  fastify.post(
    "/v1/leistungsplaene/:id/generate-einsaetze",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id: planId } = request.params as { id: string };

      try {
        const { startDate, endDate } = generateEinsaetzeSchema.parse(
          request.body,
        );

        const [plan] = await db
          .select()
          .from(leistungsplaene)
          .where(
            and(
              eq(leistungsplaene.id, planId),
              eq(leistungsplaene.tenantId, tenantId),
              isNull(leistungsplaene.deletedAt),
            ),
          );

        if (!plan)
          return reply.status(404).send({ error: "Leistungsplan not found" });
        if (plan.status !== "freigegeben") {
          return reply
            .status(400)
            .send({ error: "Only released plans can generate Einsätze" });
        }

        const positionen = await db
          .select()
          .from(leistungsplanPositionen)
          .where(
            and(
              eq(leistungsplanPositionen.planId, planId),
              isNull(leistungsplanPositionen.deletedAt),
            ),
          );

        const start = new Date(startDate);
        const end = new Date(endDate);
        const rows: Parameters<typeof db.insert>[0]["values"] = [];

        for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const dayOfWeek = d.getDay();
          const dateStr = d.toISOString().slice(0, 10);

          // Group matching positions by date into one Einsatz
          const matchingLks = positionen
            .filter((p) => isDayMatch(p.frequenzTyp, dayOfWeek))
            .map((p) => p.lkId);

          if (matchingLks.length > 0) {
            rows.push({
              tenantId,
              planId,
              patientId: plan.patientId,
              plannedDate: dateStr,
              lkNummern: matchingLks,
              dauerMin: 30,
              status: "geplant" as const,
            });
          }
        }

        const inserted =
          rows.length > 0
            ? await db.insert(planEinsaetze).values(rows).returning()
            : [];

        return reply.status(201).send({
          generated: inserted.length,
          einsaetze: inserted,
        });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );
}
