import type { FastifyRequest, FastifyReply } from "fastify";
import { ContractsService } from "../services/contracts.js";
import { AnnexService, type AnnexType } from "../services/annex.js";
import {
  ContractCreateSchema,
  ContractUpdateSchema,
} from "../../../schemas/stammdaten.js";
import { EventsService, EventTypes } from "../../events/index.js";

const VALID_ANNEXES = new Set<AnnexType>(["A", "B", "C", "D"]);

const eventsSvc = new EventsService();

export async function registerContractRoutes(fastify: any) {
  // GET /api/v1/contracts - List contracts
  fastify.get(
    "/api/v1/contracts",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List contracts",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 50 },
            status: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { page = 1, limit = 50, status } = request.query as any;

        const service = new ContractsService(tenantId);
        const result = await service.list(page, limit, { status });

        return reply.code(200).send({
          data: result.data,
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
            message:
              error instanceof Error
                ? error.message
                : "Failed to list contracts",
          },
        });
      }
    },
  );

  // POST /api/v1/contracts - Create contract
  fastify.post(
    "/api/v1/contracts",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new contract",
        tags: ["Stammdaten"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = ContractCreateSchema.parse(request.body);

        const service = new ContractsService(tenantId);
        const contract = await service.create(data);

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_CONTRACT_CREATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { contractId: contract?.id, sgbType: data.sgbType },
          })
          .catch(() => {});

        return reply.code(201).send({
          data: contract,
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
            message:
              error instanceof Error
                ? error.message
                : "Failed to create contract",
          },
        });
      }
    },
  );

  // GET /api/v1/contracts/:id - Get contract by ID
  fastify.get(
    "/api/v1/contracts/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get contract details with Leistungen",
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

        const service = new ContractsService(tenantId);
        const contract = await service.findById(id);

        if (!contract) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Contract not found",
            },
          });
        }

        const leistungen = await service.getLeistungen(id);

        return reply.code(200).send({
          data: {
            ...contract,
            leistungen,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to get contract",
          },
        });
      }
    },
  );

  // PATCH /api/v1/contracts/:id - Update contract
  fastify.patch(
    "/api/v1/contracts/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update contract",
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
        const data = ContractUpdateSchema.parse(request.body);

        const service = new ContractsService(tenantId);
        const contract = await service.update(id, data);

        if (!contract) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Contract not found",
            },
          });
        }

        return reply.code(200).send({
          data: contract,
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
            message:
              error instanceof Error
                ? error.message
                : "Failed to update contract",
          },
        });
      }
    },
  );

  // POST /api/v1/contracts/:id/leistungen - Add Leistungskomplex to contract
  fastify.post(
    "/api/v1/contracts/:id/leistungen",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Add Leistungskomplex to contract",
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
        const { leistungskomplexId, frequency } = request.body as any;

        if (!leistungskomplexId || !frequency) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "leistungskomplexId and frequency are required",
            },
          });
        }

        const service = new ContractsService(tenantId);
        const leistung = await service.addLeistung(
          id,
          leistungskomplexId,
          frequency,
        );

        return reply.code(201).send({
          data: leistung,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "ADD_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to add Leistungskomplex",
          },
        });
      }
    },
  );

  // DELETE /api/v1/contracts/:id/leistungen/:lkId - Remove Leistungskomplex from contract
  fastify.delete(
    "/api/v1/contracts/:id/leistungen/:lkId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Remove Leistungskomplex from contract",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            lkId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, lkId } = request.params as { id: string; lkId: string };

        const service = new ContractsService(tenantId);
        await service.removeLeistung(id, lkId);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "REMOVE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to remove Leistungskomplex",
          },
        });
      }
    },
  );

  // POST /api/v1/contracts/:id/annexes/:annex/sign
  fastify.post(
    "/api/v1/contracts/:id/annexes/:annex/sign",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Sign a DSGVO annex for a contract (A/B/C/D)",
        tags: ["DSGVO"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            annex: { type: "string", enum: ["A", "B", "C", "D"] },
          },
        },
        body: { type: "object", properties: { deviceId: { type: "string" } } },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, annex } = request.params as { id: string; annex: string };
        const { deviceId } = (request.body as any) ?? {};

        if (!VALID_ANNEXES.has(annex as AnnexType)) {
          return reply
            .code(422)
            .send({
              error: {
                code: "INVALID_ANNEX",
                message: "annex must be A, B, C or D",
              },
            });
        }

        const svc = new AnnexService(tenantId);
        const updated = await svc.signAnnex(id, annex as AnnexType, {
          deviceId,
          ipAddress: request.ip,
          actorUserId: (request.user as any).sub,
        });

        return reply.code(200).send({ data: updated });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : "Failed to sign annex";
        const code = msg === "Contract not found" ? 404 : 400;
        return reply
          .code(code)
          .send({
            error: {
              code: code === 404 ? "NOT_FOUND" : "SIGN_ERROR",
              message: msg,
            },
          });
      }
    },
  );

  // POST /api/v1/contracts/:id/annexes/:annex/revoke
  fastify.post(
    "/api/v1/contracts/:id/annexes/:annex/revoke",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Revoke a DSGVO annex for a contract (A/B/C/D)",
        tags: ["DSGVO"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            annex: { type: "string", enum: ["A", "B", "C", "D"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, annex } = request.params as { id: string; annex: string };

        if (!VALID_ANNEXES.has(annex as AnnexType)) {
          return reply
            .code(422)
            .send({
              error: {
                code: "INVALID_ANNEX",
                message: "annex must be A, B, C or D",
              },
            });
        }

        const svc = new AnnexService(tenantId);
        const updated = await svc.revokeAnnex(id, annex as AnnexType, {
          ipAddress: request.ip,
          actorUserId: (request.user as any).sub,
        });

        return reply.code(200).send({ data: updated });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : "Failed to revoke annex";
        const code = msg === "Contract not found" ? 404 : 400;
        return reply
          .code(code)
          .send({
            error: {
              code: code === 404 ? "NOT_FOUND" : "REVOKE_ERROR",
              message: msg,
            },
          });
      }
    },
  );

  // GET /api/v1/contracts/:id/annexes/audit-log
  fastify.get(
    "/api/v1/contracts/:id/annexes/audit-log",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get DSGVO annex audit log for a contract",
        tags: ["DSGVO"],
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

        const svc = new AnnexService(tenantId);
        const log = await svc.getAuditLog(id);

        return reply.code(200).send({ data: log });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to get audit log",
          },
        });
      }
    },
  );

  // GET /api/v1/patients/:patientId/contracts - Get contracts for a patient
  fastify.get(
    "/api/v1/patients/:patientId/contracts",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get contracts for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
        },
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 10 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { page = 1, limit = 10 } = request.query as any;

        const service = new ContractsService(tenantId);
        const result = await service.findByPatient(patientId, page, limit);

        return reply.code(200).send({
          data: result.data,
          meta: {
            page,
            limit,
            total: result.total,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to get patient contracts",
          },
        });
      }
    },
  );
}
