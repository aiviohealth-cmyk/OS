import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { asTenantId } from "@orai/db";
import { TenantVollkostensaetzeService } from "../services/vollkostensaetze.js";
import type { CreateVollkostensatzData } from "../services/vollkostensaetze.js";

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerVollkostensaetzeRoutes(fastify: any) {
  fastify.get(
    "/api/v1/tenants/:tenantId/vollkostensaetze",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { tenantId } = request.params as { tenantId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      try {
        const service = new TenantVollkostensaetzeService(asTenantId(tenantId));
        const list = await service.list();
        return reply.code(200).send({ data: list });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch vollkostensaetze",
          },
        });
      }
    }
  );

  fastify.post(
    "/api/v1/tenants/:tenantId/vollkostensaetze",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { tenantId } = request.params as { tenantId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      try {
        const schema = z.object({
          qualificationId: z.string(),
          rateEurPerHour: z.number().positive(),
          gueltigAb: z.string(),
          gueltigBis: z.string().optional().nullable(),
        });
        const body = schema.parse(request.body) as CreateVollkostensatzData;
        const service = new TenantVollkostensaetzeService(asTenantId(tenantId));
        const result = await service.create(body);
        return reply.code(201).send({ data: result });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create vollkostensatz",
          },
        });
      }
    }
  );

  fastify.put(
    "/api/v1/tenants/:tenantId/vollkostensaetze/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { tenantId, id } = request.params as { tenantId: string; id: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      try {
        const body = z
          .object({
            rateEurPerHour: z.number().positive().optional(),
            gueltigAb: z.string().optional(),
            gueltigBis: z.string().optional().nullable(),
          })
          .parse(request.body);

        const service = new TenantVollkostensaetzeService(asTenantId(tenantId));
        const result = await service.update(id, body);

        if (!result) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Vollkostensatz not found" },
          });
        }

        return reply.code(200).send({ data: result });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update vollkostensatz",
          },
        });
      }
    }
  );

  fastify.delete(
    "/api/v1/tenants/:tenantId/vollkostensaetze/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { tenantId, id } = request.params as { tenantId: string; id: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      try {
        const service = new TenantVollkostensaetzeService(asTenantId(tenantId));
        const deleted = await service.reset(id);

        if (!deleted) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Vollkostensatz not found" },
          });
        }

        return reply.code(204).send();
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete vollkostensatz",
          },
        });
      }
    }
  );
}
