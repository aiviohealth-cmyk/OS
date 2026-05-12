import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { EinsaetzeService } from "../services/einsaetze.js";
import type { CreateEinsatzInput, UpdateEinsatzInput } from "../services/einsaetze.js";

const einsatzSchema = z.object({
  name: z.string().min(1).max(100),
  zeitfensterStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  zeitfensterEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  fixeStartzeit: z.boolean().default(false),
  startTyp: z.enum(["wunsch", "pflicht"]).default("wunsch"),
  sortOrder: z.number().int().nonnegative().default(0),
});

const leistungSchema = z.object({
  leistungskomplexId: z.string().uuid(),
  wochentage: z.array(z.number().int().min(0).max(6)).default([]),
  intervall: z.enum(["daily", "custom"]).default("daily"),
});

const createSchema = z.object({
  leistungsplanungId: z.string().uuid(),
  einsatz: einsatzSchema,
  leistungen: z.array(leistungSchema),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  zeitfensterStart: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  zeitfensterEnd: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  fixeStartzeit: z.boolean().optional(),
  startTyp: z.enum(["wunsch", "pflicht"]).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  leistungen: z.array(leistungSchema).optional(),
});

export async function einsaetzeRoutes(fastify: FastifyInstance) {
  // GET /v1/kv/leistungsplanungen/:planungId/einsaetze
  fastify.get(
    "/v1/kv/leistungsplanungen/:planungId/einsaetze",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { planungId } = request.params as { planungId: string };

      const svc = new EinsaetzeService(tenantId);
      const results = await svc.getByPlanungId(planungId);
      return reply.send(results);
    }
  );

  // POST /v1/kv/leistungsplanungen/:planungId/einsaetze
  fastify.post(
    "/v1/kv/leistungsplanungen/:planungId/einsaetze",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { planungId } = request.params as { planungId: string };
        const body = createSchema.parse(request.body);
        const svc = new EinsaetzeService(tenantId);
        const result = await svc.create({
          leistungsplanungId: planungId,
          einsatz: body.einsatz as CreateEinsatzInput["einsatz"],
          leistungen: body.leistungen as CreateEinsatzInput["leistungen"],
        });
        return reply.status(201).send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/kv/einsaetze/:id
  fastify.get(
    "/v1/kv/einsaetze/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EinsaetzeService(tenantId);
      const result = await svc.getById(id);
      if (!result) return reply.status(404).send({ error: "Not found" });
      return reply.send(result);
    }
  );

  // PATCH /v1/kv/einsaetze/:id
  fastify.patch(
    "/v1/kv/einsaetze/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const data = updateSchema.parse(request.body) as UpdateEinsatzInput;
        const svc = new EinsaetzeService(tenantId);
        const result = await svc.update(id, data);
        if (!result) return reply.status(404).send({ error: "Not found" });
        return reply.send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // DELETE /v1/kv/einsaetze/:id
  fastify.delete(
    "/v1/kv/einsaetze/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const svc = new EinsaetzeService(tenantId);
        await svc.delete(id);
        return reply.status(204).send();
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    }
  );
}
