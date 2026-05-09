// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  leistungsplaene,
  leistungsplanPositionen,
  leistungsplanStatusEnum,
} from "@aivio/db";
import { db } from "@aivio/db";
import { and, eq, isNull } from "@aivio/db";

const positionSchema = z.object({
  lkId: z.string(),
  frequenzTyp: z.enum([
    "taeglich",
    "3x_woechentlich",
    "woechentlich",
    "nach_bedarf",
  ]),
  frequenzWert: z.number().int().positive().default(1),
  priceCents: z.number().int().nonnegative().default(0),
  position: z.number().int().nonnegative().default(0),
});

const createLeistungsplanSchema = z.object({
  gueltigAb: z.string().date(),
  gueltigBis: z.string().date().optional(),
  pflegegradStufe: z.number().int().min(1).max(5),
  positionen: z.array(positionSchema).min(1),
});

export async function leistungsplaeneRoutes(fastify: FastifyInstance) {
  // POST /v1/patients/:patientId/leistungsplaene
  fastify.post(
    "/v1/patients/:patientId/leistungsplaene",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId } = request.params as { patientId: string };

      try {
        const data = createLeistungsplanSchema.parse(request.body);

        const [plan] = await db
          .insert(leistungsplaene)
          .values({
            tenantId,
            patientId,
            gueltigAb: data.gueltigAb,
            gueltigBis: data.gueltigBis ?? null,
            pflegegradStufe: data.pflegegradStufe,
            createdByUserId: request.user.userId ?? null,
          })
          .returning();

        if (data.positionen.length > 0) {
          await db.insert(leistungsplanPositionen).values(
            data.positionen.map((pos, i) => ({
              planId: plan.id,
              lkId: pos.lkId,
              frequenzTyp: pos.frequenzTyp,
              frequenzWert: pos.frequenzWert,
              priceCents: pos.priceCents,
              position: pos.position ?? i,
            })),
          );
        }

        const positionen = await db
          .select()
          .from(leistungsplanPositionen)
          .where(eq(leistungsplanPositionen.planId, plan.id));

        return reply.status(201).send({ ...plan, positionen });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/patients/:patientId/leistungsplaene
  fastify.get(
    "/v1/patients/:patientId/leistungsplaene",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId } = request.params as { patientId: string };

      const plans = await db
        .select()
        .from(leistungsplaene)
        .where(
          and(
            eq(leistungsplaene.tenantId, tenantId),
            eq(leistungsplaene.patientId, patientId),
            isNull(leistungsplaene.deletedAt),
          ),
        );

      return reply.send(plans);
    },
  );

  // GET /v1/leistungsplaene/:id
  fastify.get(
    "/v1/leistungsplaene/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };

      const [plan] = await db
        .select()
        .from(leistungsplaene)
        .where(
          and(
            eq(leistungsplaene.id, id),
            eq(leistungsplaene.tenantId, tenantId),
            isNull(leistungsplaene.deletedAt),
          ),
        );

      if (!plan) return reply.status(404).send({ error: "Not found" });

      const positionen = await db
        .select()
        .from(leistungsplanPositionen)
        .where(
          and(
            eq(leistungsplanPositionen.planId, id),
            isNull(leistungsplanPositionen.deletedAt),
          ),
        )
        .orderBy(leistungsplanPositionen.position);

      return reply.send({ ...plan, positionen });
    },
  );

  // PATCH /v1/leistungsplaene/:id
  fastify.patch(
    "/v1/leistungsplaene/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };

      try {
        const { status } = z
          .object({ status: z.enum(["entwurf", "freigegeben", "archiviert"]) })
          .parse(request.body);

        const [existing] = await db
          .select()
          .from(leistungsplaene)
          .where(
            and(
              eq(leistungsplaene.id, id),
              eq(leistungsplaene.tenantId, tenantId),
              isNull(leistungsplaene.deletedAt),
            ),
          );

        if (!existing) return reply.status(404).send({ error: "Not found" });

        if (existing.status === "archiviert") {
          return reply
            .status(400)
            .send({ error: "Archived plans cannot be modified" });
        }
        if (existing.status === "freigegeben" && status === "entwurf") {
          return reply
            .status(400)
            .send({ error: "Released plans cannot be reverted to draft" });
        }

        const [updated] = await db
          .update(leistungsplaene)
          .set({ status, updatedAt: new Date() })
          .where(eq(leistungsplaene.id, id))
          .returning();

        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/leistungsplaene/:id/positionen/:posId
  fastify.delete(
    "/v1/leistungsplaene/:id/positionen/:posId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id: planId, posId } = request.params as {
        id: string;
        posId: string;
      };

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

      if (!plan) return reply.status(404).send({ error: "Plan not found" });
      if (plan.status !== "entwurf") {
        return reply
          .status(400)
          .send({ error: "Only draft plans can be modified" });
      }

      await db
        .update(leistungsplanPositionen)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(leistungsplanPositionen.id, posId),
            eq(leistungsplanPositionen.planId, planId),
          ),
        );

      return reply.status(204).send();
    },
  );
}
