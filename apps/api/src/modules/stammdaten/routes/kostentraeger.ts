import type { FastifyReply, FastifyRequest } from "fastify";
import {
  KostentraegerCreateSchema,
  KostentraegerUpdateSchema,
} from "../../../schemas/stammdaten.js";
import { EventTypes, EventsService } from "../../events/index.js";
import { KostentraegerService } from "../services/kostentraeger.js";

const eventsSvc = new EventsService();

export async function registerKostentraegerRoutes(fastify: any) {
  // GET /api/v1/kostentraeger - List Kostenträger
  fastify.get(
    "/api/v1/kostentraeger",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List Kostenträger (insurance carriers)",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 10 },
            search: { type: "string" },
            type: { type: "string" },
            active: { type: "boolean" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { page = 1, limit = 10, search, type, active } = request.query as any;

        const service = new KostentraegerService(tenantId);
        const result = await service.list(page, limit, {
          search,
          type,
          active: active === "true" ? true : active === "false" ? false : undefined,
        });

        // Transform to autocomplete-friendly format
        const formattedData = result.data.map((item: any) => ({
          id: item.id,
          name: item.name,
          ikNummer: item.ikNummer,
          type: item.type,
        }));

        return reply.code(200).send({
          data: formattedData,
          meta: {
            page,
            limit,
            total: result.total,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list Kostenträger",
          },
        });
      }
    }
  );

  // POST /api/v1/kostentraeger - Create Kostenträger
  fastify.post(
    "/api/v1/kostentraeger",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new Kostenträger",
        tags: ["Stammdaten"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = KostentraegerCreateSchema.parse(request.body);

        const service = new KostentraegerService(tenantId);
        const kostentraeger = await service.create(data);

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_KOSTENTRAEGER_CREATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { kostentraegerId: kostentraeger?.id },
          })
          .catch(() => {});

        return reply.code(201).send({
          data: kostentraeger,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create Kostenträger",
          },
        });
      }
    }
  );

  // GET /api/v1/kostentraeger/:id - Get Kostenträger by ID
  fastify.get(
    "/api/v1/kostentraeger/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get Kostenträger details",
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

        const service = new KostentraegerService(tenantId);
        const kostentraeger = await service.findById(id);

        if (!kostentraeger) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Kostenträger not found",
            },
          });
        }

        return reply.code(200).send({
          data: kostentraeger,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get Kostenträger",
          },
        });
      }
    }
  );

  // GET /api/v1/kostentraeger/by-ik/:ikNummer - Get Kostenträger by IK-Nummer
  fastify.get(
    "/api/v1/kostentraeger/by-ik/:ikNummer",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get Kostenträger by IK-Nummer",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { ikNummer: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { ikNummer } = request.params as { ikNummer: string };

        const service = new KostentraegerService(tenantId);
        const kostentraeger = await service.findByIkNummer(ikNummer);

        if (!kostentraeger) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Kostenträger not found",
            },
          });
        }

        return reply.code(200).send({
          data: kostentraeger,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get Kostenträger",
          },
        });
      }
    }
  );

  // PATCH /api/v1/kostentraeger/:id - Update Kostenträger
  fastify.patch(
    "/api/v1/kostentraeger/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update Kostenträger",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const data = KostentraegerUpdateSchema.parse(request.body);

        const service = new KostentraegerService(tenantId);
        const kostentraeger = await service.update(id, data);

        if (!kostentraeger) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Kostenträger not found",
            },
          });
        }

        return reply.code(200).send({
          data: kostentraeger,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update Kostenträger",
          },
        });
      }
    }
  );

  // PATCH /api/v1/kostentraeger/:id/active - Toggle active status
  fastify.patch(
    "/api/v1/kostentraeger/:id/active",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Toggle Kostenträger active status",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: { active: { type: "boolean" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const { active } = request.body as { active: boolean };

        if (typeof active !== "boolean") {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "active must be a boolean",
            },
          });
        }

        const service = new KostentraegerService(tenantId);
        const kostentraeger = await service.updateActive(id, active);

        if (!kostentraeger) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Kostenträger not found",
            },
          });
        }

        return reply.code(200).send({
          data: kostentraeger,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update Kostenträger",
          },
        });
      }
    }
  );

  // POST /api/v1/kostentraeger/from-gkv - Create Kostenträger from GKV-Directory
  fastify.post(
    "/api/v1/kostentraeger/from-gkv",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create or find Kostenträger from GKV directory (idempotent by IK-Nummer)",
        tags: ["Stammdaten"],
        body: {
          type: "object",
          properties: {
            gkvDirectoryId: { type: "string", format: "uuid" },
          },
          required: ["gkvDirectoryId"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { gkvDirectoryId } = request.body as { gkvDirectoryId: string };

        const service = new KostentraegerService(tenantId);
        const result = await service.upsertFromGkv(gkvDirectoryId);

        if (!result) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "GKV directory entry not found",
            },
          });
        }

        return reply.code(200).send({
          data: result,
        });
      } catch (error) {
        if (error instanceof Error && error.message === "GKV directory entry not found") {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "GKV directory entry not found",
            },
          });
        }
        const isDbError =
          error instanceof Error &&
          (error.message.includes("relation") ||
            error.message.includes("column") ||
            error.message.includes("connection") ||
            error.message.includes("timeout"));
        return reply.code(isDbError ? 500 : 400).send({
          error: {
            code: isDbError ? "DATABASE_ERROR" : "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create/find Kostenträger",
          },
        });
      }
    }
  );
}
