import type { FastifyRequest, FastifyReply } from "fastify";
import { LeistungskomplexeService } from "../services/leistungskomplexe.js";

export async function registerLeistungskomplexeRoutes(fastify: any) {
  // GET /api/v1/leistungskomplexe - List Leistungskomplexe for a Bundesland
  fastify.get(
    "/api/v1/leistungskomplexe",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List Leistungskomplexe (billing codes for a Bundesland)",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            bundesland: { type: "string", default: "NRW" },
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 50 },
            sgbType: { type: "string" },
            search: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const {
          bundesland = "NRW",
          page = 1,
          limit = 50,
          sgbType,
          search,
        } = request.query as any;

        const service = new LeistungskomplexeService();
        const result = await service.list(bundesland, page, limit, {
          sgbType,
          search,
        });

        return reply.code(200).send({
          data: result.data,
          meta: {
            page,
            limit,
            total: result.total,
            bundesland,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to list Leistungskomplexe",
          },
        });
      }
    },
  );

  // GET /api/v1/leistungskomplexe/:id - Get Leistungskomplex by ID
  fastify.get(
    "/api/v1/leistungskomplexe/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get Leistungskomplex details",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        const service = new LeistungskomplexeService();
        const lk = await service.findById(id);

        if (!lk) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Leistungskomplex not found",
            },
          });
        }

        return reply.code(200).send({
          data: lk,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to get Leistungskomplex",
          },
        });
      }
    },
  );

  // GET /api/v1/leistungskomplexe/bundesland/:bundesland/catalog - Get full catalog for Bundesland
  fastify.get(
    "/api/v1/leistungskomplexe/bundesland/:bundesland/catalog",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Get full catalog for a Bundesland (for tour/contract setup)",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { bundesland: { type: "string" } },
        },
        querystring: {
          type: "object",
          properties: { sgbType: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { bundesland } = request.params as { bundesland: string };
        const { sgbType } = request.query as any;

        const service = new LeistungskomplexeService();
        const catalog = await service.getBundeslandCatalog(bundesland, sgbType);

        return reply.code(200).send({
          data: catalog,
          meta: {
            bundesland,
            sgbType: sgbType || null,
            count: catalog.length,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to get catalog",
          },
        });
      }
    },
  );

  // GET /api/v1/leistungskomplexe/supported-bundeslaender - Get all supported Bundesländer
  fastify.get(
    "/api/v1/leistungskomplexe/supported-bundeslaender",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Get list of supported Bundesländer with Leistungskomplexe",
        tags: ["Stammdaten"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const service = new LeistungskomplexeService();
        const bundeslaender = await service.getSupportedBundeslaender();

        return reply.code(200).send({
          data: bundeslaender,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to list Bundesländer",
          },
        });
      }
    },
  );

  // GET /api/v1/leistungskomplexe/:lkNumber/nrw - Get Leistungskomplex by number (NRW-specific shortcut)
  fastify.get(
    "/api/v1/leistungskomplexe/:lkNumber/nrw",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get NRW Leistungskomplex by LK-Number",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { lkNumber: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { lkNumber } = request.params as { lkNumber: string };

        const service = new LeistungskomplexeService();
        const lk = await service.findByLkNumber(lkNumber, "NRW");

        if (!lk) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Leistungskomplex not found",
            },
          });
        }

        return reply.code(200).send({
          data: lk,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to get Leistungskomplex",
          },
        });
      }
    },
  );
}
