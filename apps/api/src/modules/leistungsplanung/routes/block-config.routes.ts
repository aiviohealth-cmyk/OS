import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { BlockConfigService } from "../services/BlockConfigService.js";
import type { CreateBlockConfigInput } from "../services/BlockConfigService.js";

const createSchema = z.object({
  name: z.string().min(1),
  zeitfensterVon: z.string().min(1),
  zeitfensterBis: z.string().min(1),
  sortOrder: z.number().int().nonnegative().optional(),
  isAktiviert: z.boolean().optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  zeitfensterVon: z.string().min(1).optional(),
  zeitfensterBis: z.string().min(1).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  isAktiviert: z.boolean().optional(),
});

export async function blockConfigRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/v1/companies/:companyId/leistungsplanung-config",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const svc = new BlockConfigService(tenantId);
      return reply.send(await svc.list());
    }
  );

  fastify.put(
    "/v1/companies/:companyId/leistungsplanung-config",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const body = createSchema.parse(request.body);
        const svc = new BlockConfigService(tenantId);
        return reply.status(201).send(await svc.create(body as CreateBlockConfigInput));
      } catch {
        return reply.status(400).send({ error: "Invalid input" });
      }
    }
  );

  fastify.patch(
    "/v1/companies/:companyId/leistungsplanung-config/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const body = updateSchema.parse(request.body);
        const svc = new BlockConfigService(tenantId);
        return reply.send(await svc.update(id, body));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid input";
        return reply.status(400).send({ error: msg });
      }
    }
  );

  fastify.delete(
    "/v1/companies/:companyId/leistungsplanung-config/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const svc = new BlockConfigService(tenantId);
        await svc.delete(id);
        return reply.status(204).send();
      } catch {
        return reply.status(404).send({ error: "Not found" });
      }
    }
  );
}
