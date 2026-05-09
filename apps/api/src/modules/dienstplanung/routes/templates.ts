// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { TemplatesService } from "../services/templates.js";

const SHIFT_TYPES = ["morning", "afternoon", "evening", "night", "on_call", "custom"] as const;

const createTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  shiftType: z.enum(SHIFT_TYPES),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  requiredQualifications: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

const updateTemplateSchema = createTemplateSchema.partial();

export async function templatesRoutes(fastify: FastifyInstance) {
  // GET /v1/shift-templates
<<<<<<< HEAD
  fastify.get<{ Querystring: { activeOnly?: string } }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/shift-templates",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new TemplatesService(tenantId);
      const results = await svc.list(request.query.activeOnly !== "false");
=======
      const { activeOnly } = request.query as { activeOnly?: string };
      const svc = new TemplatesService(tenantId);
      const results = await svc.list(activeOnly !== "false");
>>>>>>> develop
      return reply.send(results);
    }
  );

  // POST /v1/shift-templates
  fastify.post(
    "/v1/shift-templates",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createTemplateSchema.parse(request.body);
        const svc = new TemplatesService(tenantId);
<<<<<<< HEAD
        const template = await svc.create(data as any);
=======
        const template = await svc.create(data);
>>>>>>> develop
        return reply.status(201).send(template);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/shift-templates/:id
<<<<<<< HEAD
  fastify.get<{ Params: { id: string } }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/shift-templates/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new TemplatesService(tenantId);
      const template = await svc.getById(request.params.id);
=======
      const { id } = request.params as { id: string };
      const svc = new TemplatesService(tenantId);
      const template = await svc.getById(id);
>>>>>>> develop
      if (!template) return reply.status(404).send({ error: "Template not found" });
      return reply.send(template);
    }
  );

  // PUT /v1/shift-templates/:id
<<<<<<< HEAD
  fastify.put<{ Params: { id: string } }>(
=======
  fastify.put(
>>>>>>> develop
    "/v1/shift-templates/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
<<<<<<< HEAD
        const data = updateTemplateSchema.parse(request.body);
        const svc = new TemplatesService(tenantId);
        const updated = await svc.update(request.params.id, data);
=======
        const { id } = request.params as { id: string };
        const data = updateTemplateSchema.parse(request.body);
        const svc = new TemplatesService(tenantId);
        const updated = await svc.update(id, data);
>>>>>>> develop
        if (!updated) return reply.status(404).send({ error: "Template not found" });
        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // DELETE /v1/shift-templates/:id
<<<<<<< HEAD
  fastify.delete<{ Params: { id: string } }>(
=======
  fastify.delete(
>>>>>>> develop
    "/v1/shift-templates/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new TemplatesService(tenantId);
      const deleted = await svc.delete(request.params.id);
      if (!deleted) return reply.status(404).send({ error: "Template not found" });
=======
      const { id } = request.params as { id: string };
      const svc = new TemplatesService(tenantId);
      const existing = await svc.getById(id);
      if (!existing) return reply.status(404).send({ error: "Template not found" });
      await svc.delete(id);
>>>>>>> develop
      return reply.status(204).send();
    }
  );
}
