// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { AvailabilityService } from "../services/availability.js";

const AVAILABILITY_TYPES = [
  "available",
  "unavailable",
  "vacation",
  "sick",
  "training",
  "requested_off",
] as const;

const createAvailabilitySchema = z.object({
  staffId: z.string().min(1),
  availabilityDate: z.string().date(),
  availabilityType: z.enum(AVAILABILITY_TYPES),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  note: z.string().optional(),
});

const updateAvailabilitySchema = createAvailabilitySchema
  .partial()
  .omit({ staffId: true, availabilityDate: true });

export async function availabilityRoutes(fastify: FastifyInstance) {
  // GET /v1/availability
<<<<<<< HEAD
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/availability",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, dateFrom, dateTo } = request.query;
      const svc = new AvailabilityService(tenantId);
      const results = await svc.list({ staffId, dateFrom, dateTo });
      return reply.send(results);
    }
  );
=======
  fastify.get("/v1/availability", { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const tenantId = request.user?.tenantId;
    if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

    const { staffId, dateFrom, dateTo } = request.query as Record<string, string>;
    const svc = new AvailabilityService(tenantId);
    const results = await svc.list({ staffId, dateFrom, dateTo });
    return reply.send(results);
  });
>>>>>>> develop

  // POST /v1/availability
  fastify.post(
    "/v1/availability",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createAvailabilitySchema.parse(request.body);
        const svc = new AvailabilityService(tenantId);
<<<<<<< HEAD
        const record = await svc.create(data as any);
=======
        const record = await svc.create(data);
>>>>>>> develop
        return reply.status(201).send(record);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/availability/:id
<<<<<<< HEAD
  fastify.get<{ Params: { id: string } }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/availability/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new AvailabilityService(tenantId);
      const record = await svc.getById(request.params.id);
=======
      const { id } = request.params as { id: string };
      const svc = new AvailabilityService(tenantId);
      const record = await svc.getById(id);
>>>>>>> develop
      if (!record) return reply.status(404).send({ error: "Availability record not found" });
      return reply.send(record);
    }
  );

  // PUT /v1/availability/:id
<<<<<<< HEAD
  fastify.put<{ Params: { id: string } }>(
=======
  fastify.put(
>>>>>>> develop
    "/v1/availability/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
<<<<<<< HEAD
        const data = updateAvailabilitySchema.parse(request.body);
        const svc = new AvailabilityService(tenantId);
        const updated = await svc.update(request.params.id, data);
=======
        const { id } = request.params as { id: string };
        const data = updateAvailabilitySchema.parse(request.body);
        const svc = new AvailabilityService(tenantId);
        const updated = await svc.update(id, data);
>>>>>>> develop
        if (!updated) return reply.status(404).send({ error: "Availability record not found" });
        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // DELETE /v1/availability/:id
<<<<<<< HEAD
  fastify.delete<{ Params: { id: string } }>(
=======
  fastify.delete(
>>>>>>> develop
    "/v1/availability/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new AvailabilityService(tenantId);
      const deleted = await svc.delete(request.params.id);
      if (!deleted) return reply.status(404).send({ error: "Availability record not found" });
=======
      const { id } = request.params as { id: string };
      const svc = new AvailabilityService(tenantId);
      const existing = await svc.getById(id);
      if (!existing) return reply.status(404).send({ error: "Availability record not found" });
      await svc.delete(id);
>>>>>>> develop
      return reply.status(204).send();
    }
  );
}
