// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ConstraintsService } from "../services/constraints.js";

const SHIFT_TYPES = ["morning", "afternoon", "evening", "night", "on_call", "custom"] as const;

const createConstraintSchema = z.object({
  shiftType: z.enum(SHIFT_TYPES),
  requiredQualification: z.string().min(1).max(100),
  minCount: z.number().int().min(0).default(1),
  maxCount: z.number().int().min(0).optional(),
});

const updateConstraintSchema = createConstraintSchema.partial();

export async function constraintsRoutes(fastify: FastifyInstance) {
  // GET /v1/qualification-constraints
<<<<<<< HEAD
  fastify.get<{ Querystring: { shiftType?: string } }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/qualification-constraints",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new ConstraintsService(tenantId);
      const results = await svc.list(request.query.shiftType);
=======
      const { shiftType } = request.query as { shiftType?: string };
      const svc = new ConstraintsService(tenantId);
      const results = await svc.list(shiftType);
>>>>>>> develop
      return reply.send(results);
    }
  );

  // POST /v1/qualification-constraints
  fastify.post(
    "/v1/qualification-constraints",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createConstraintSchema.parse(request.body);
        const svc = new ConstraintsService(tenantId);
<<<<<<< HEAD
        const constraint = await svc.create(data as any);
=======
        const constraint = await svc.create(data);
>>>>>>> develop
        return reply.status(201).send(constraint);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/qualification-constraints/:id
<<<<<<< HEAD
  fastify.get<{ Params: { id: string } }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/qualification-constraints/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new ConstraintsService(tenantId);
      const constraint = await svc.getById(request.params.id);
=======
      const { id } = request.params as { id: string };
      const svc = new ConstraintsService(tenantId);
      const constraint = await svc.getById(id);
>>>>>>> develop
      if (!constraint) return reply.status(404).send({ error: "Constraint not found" });
      return reply.send(constraint);
    }
  );

  // PUT /v1/qualification-constraints/:id
<<<<<<< HEAD
  fastify.put<{ Params: { id: string } }>(
=======
  fastify.put(
>>>>>>> develop
    "/v1/qualification-constraints/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
<<<<<<< HEAD
        const data = updateConstraintSchema.parse(request.body);
        const svc = new ConstraintsService(tenantId);
        const updated = await svc.update(request.params.id, data);
=======
        const { id } = request.params as { id: string };
        const data = updateConstraintSchema.parse(request.body);
        const svc = new ConstraintsService(tenantId);
        const updated = await svc.update(id, data);
>>>>>>> develop
        if (!updated) return reply.status(404).send({ error: "Constraint not found" });
        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // DELETE /v1/qualification-constraints/:id
<<<<<<< HEAD
  fastify.delete<{ Params: { id: string } }>(
=======
  fastify.delete(
>>>>>>> develop
    "/v1/qualification-constraints/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new ConstraintsService(tenantId);
      const deleted = await svc.delete(request.params.id);
      if (!deleted) return reply.status(404).send({ error: "Constraint not found" });
=======
      const { id } = request.params as { id: string };
      const svc = new ConstraintsService(tenantId);
      const existing = await svc.getById(id);
      if (!existing) return reply.status(404).send({ error: "Constraint not found" });
      await svc.delete(id);
>>>>>>> develop
      return reply.status(204).send();
    }
  );
}
