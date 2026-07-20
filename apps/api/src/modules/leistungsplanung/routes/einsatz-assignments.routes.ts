import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  type EinsatzAssignmentInput,
  EinsatzAssignmentService,
} from "../services/EinsatzAssignmentService.js";

const einsatzSchema = z.object({
  einsatzKey: z.string(),
  name: z.string(),
  zeitfensterVon: z.string(),
  zeitfensterBis: z.string(),
  sortOrder: z.number().int().nonnegative().default(0),
  leistungen: z
    .array(
      z.object({
        unverplanteLeistungId: z.string().uuid(),
        wochentage: z.array(z.number().int().min(0).max(6)),
        sortOrder: z.number().int().nonnegative().default(0),
      })
    )
    .default([]),
});

const upsertBodySchema = z.object({
  einsaetze: z.array(einsatzSchema),
});

export async function einsatzAssignmentsRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/einsatz-assignments",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { planId } = request.params as {
        patientId: string;
        planId: string;
      };
      const svc = new EinsatzAssignmentService(tenantId);
      return reply.send(await svc.getByPlan(planId));
    }
  );

  fastify.put(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/einsatz-assignments",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { planId } = request.params as {
          patientId: string;
          planId: string;
        };
        const body = upsertBodySchema.parse(request.body);
        const svc = new EinsatzAssignmentService(tenantId);
        const result = await svc.upsert(planId, body as EinsatzAssignmentInput);
        return reply.status(200).send(result);
      } catch (err) {
        return reply.status(400).send({ error: String(err) });
      }
    }
  );
}
