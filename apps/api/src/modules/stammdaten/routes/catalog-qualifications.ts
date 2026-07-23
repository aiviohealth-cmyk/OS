import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { QualificationsService } from "../services/qualifications.js";

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerCatalogQualificationsRoutes(fastify: any) {
  // GET /api/v1/qualifications?bundesland=<code>
  fastify.get(
    "/api/v1/qualifications",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { bundesland } = request.query as { bundesland?: string };

      const service = new QualificationsService(user.tenantId);
      // Derive bundesland from tenant if not provided in query param
      const list = await service.listByBundesland(bundesland);
      return reply.code(200).send({ data: list });
    }
  );

  // PATCH /api/v1/qualifications/:id
  fastify.patch(
    "/api/v1/qualifications/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { id } = request.params as { id: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const body = z
          .object({
            name: z.string().optional(),
            bundesland: z.string().optional(),
            description: z.string().nullable().optional(),
            category: z.string().optional(),
            recommendedVollkostensatzEurPerHour: z.number().int().nullable().optional(),
          })
          .parse(request.body);

        const service = new QualificationsService(user.tenantId);
        const updated = await service.updateQualification(id, body);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply
            .code(422)
            .send({ error: { code: "VALIDATION_ERROR", message: error.message } });
        }
        const message = error instanceof Error ? error.message : "Failed to update qualification";
        return reply.code(422).send({ error: { code: "UPDATE_ERROR", message } });
      }
    }
  );

  // GET /api/v1/staff/:staffId/catalog-qualifications
  fastify.get(
    "/api/v1/staff/:staffId/catalog-qualifications",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new QualificationsService(user.tenantId);
      const list = await service.listStaffQualifications(staffId);
      return reply.code(200).send({ data: list });
    }
  );

  // POST /api/v1/staff/:staffId/catalog-qualifications
  fastify.post(
    "/api/v1/staff/:staffId/catalog-qualifications",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const body = z
          .object({
            qualificationId: z.string(),
          })
          .parse(request.body);

        const service = new QualificationsService(user.tenantId);
        const result = await service.assignQualification(staffId, body.qualificationId);
        return reply.code(201).send({ data: result });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply
            .code(422)
            .send({ error: { code: "VALIDATION_ERROR", message: error.message } });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to assign qualification",
          },
        });
      }
    }
  );

  // DELETE /api/v1/staff/:staffId/catalog-qualifications/:assignmentId
  fastify.delete(
    "/api/v1/staff/:staffId/catalog-qualifications/:assignmentId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId, assignmentId } = request.params as { staffId: string; assignmentId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new QualificationsService(user.tenantId);
      const deleted = await service.unassignQualification(assignmentId);

      if (!deleted) {
        return reply
          .code(404)
          .send({ error: { code: "NOT_FOUND", message: "Qualification assignment not found" } });
      }
      return reply.code(204).send();
    }
  );
}
