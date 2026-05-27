import type { FastifyReply, FastifyRequest } from "fastify";
import { PflegegradVerlaufService } from "../services/pflegegrad_verlauf.js";

export async function registerPflegegradVerlaufRoutes(fastify: any) {
  // GET /api/v1/patients/:id/pflegegrad-verlauf - List all entries for a patient
  fastify.get(
    "/api/v1/patients/:id/pflegegrad-verlauf",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List Pflegegrad history for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new PflegegradVerlaufService(tenantId);
        const entries = await service.listByPatientId(id);

        return reply.code(200).send({
          data: entries,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list Pflegegrad history",
          },
        });
      }
    }
  );

  // POST /api/v1/patients/:id/pflegegrad-verlauf - Create new entry
  fastify.post(
    "/api/v1/patients/:id/pflegegrad-verlauf",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new Pflegegrad history entry",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["pflegeGrad", "gueltigAb"],
          properties: {
            pflegeGrad: { type: "string" },
            gueltigAb: { type: "string", format: "date" },
            gueltigBis: { type: ["string", "null"], format: "date" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const { pflegeGrad, gueltigAb, gueltigBis } = request.body as {
          pflegeGrad: string;
          gueltigAb: string;
          gueltigBis?: string | null;
        };

        const service = new PflegegradVerlaufService(tenantId);
        const entry = await service.create(id, {
          pflegeGrad,
          gueltigAb,
          gueltigBis,
        });

        return reply.code(201).send({
          data: entry,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to create Pflegegrad history entry",
          },
        });
      }
    }
  );

  // PATCH /api/v1/patients/:id/pflegegrad-verlauf/:verlaufId - Update entry
  fastify.patch(
    "/api/v1/patients/:id/pflegegrad-verlauf/:verlaufId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a Pflegegrad history entry",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            verlaufId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            pflegeGrad: { type: "string" },
            gueltigAb: { type: "string", format: "date" },
            gueltigBis: { type: ["string", "null"], format: "date" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, verlaufId } = request.params as {
          id: string;
          verlaufId: string;
        };
        const { pflegeGrad, gueltigAb, gueltigBis } = request.body as {
          pflegeGrad?: string;
          gueltigAb?: string;
          gueltigBis?: string | null;
        };

        const service = new PflegegradVerlaufService(tenantId);
        const entry = await service.update(verlaufId, id, {
          pflegeGrad,
          gueltigAb,
          gueltigBis,
        });

        if (!entry) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Pflegegrad history entry not found",
            },
          });
        }

        return reply.code(200).send({
          data: entry,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to update Pflegegrad history entry",
          },
        });
      }
    }
  );
}
