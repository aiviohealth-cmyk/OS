import type { FastifyRequest, FastifyReply } from "fastify";
import { CareInterruptionsService } from "../services/care-interruptions.js";

export async function registerCareInterruptionsRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:id/care-history",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get care history for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        response: {
          200: {
            type: "object",
            properties: {
              currentPeriod: {
                type: "object",
                properties: {
                  startDate: { type: "string" },
                  endDate: { type: ["string", "null"] },
                  status: { type: "string" },
                },
              },
              activeInterruption: {
                type: ["object", "null"],
                properties: {
                  id: { type: "string" },
                  type: { type: "string" },
                  startDate: { type: "string" },
                  endDate: { type: ["string", "null"] },
                  notes: { type: ["string", "null"] },
                },
              },
              interruptions: { type: "array" },
              billingBlocked: { type: "boolean" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const tenantId = (request.user as any).tenantId;

        const service = new CareInterruptionsService(tenantId);
        const history = await service.getCareHistory(id);

        return reply.code(200).send({
          data: history,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "FETCH_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch care history",
          },
        });
      }
    }
  );

  fastify.post(
    "/api/v1/patients/:id/care-interruptions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new care interruption",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["type", "startDate"],
          properties: {
            type: {
              type: "string",
              enum: [
                "KRANKENHAUS",
                "REHABILITATION",
                "KURZZEITPFLEGE",
                "URLAUB_KLIENT",
                "SONSTIGES",
              ],
            },
            startDate: { type: "string", format: "date" },
            endDate: { type: ["string", "null"], format: "date" },
            notes: { type: ["string", "null"] },
            carePeriodId: { type: ["string", "null"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const tenantId = (request.user as any).tenantId;
        const { type, startDate, endDate, notes, carePeriodId } = request.body as {
          type: import("@aivio/db").InterruptionType;
          startDate: string;
          endDate?: string | null;
          notes?: string | null;
          carePeriodId?: string | null;
        };

        const service = new CareInterruptionsService(tenantId);
        const interruption = await service.create(id, {
          type,
          startDate,
          endDate,
          notes,
          carePeriodId,
        });

        return reply.code(201).send({
          data: interruption,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create interruption",
          },
        });
      }
    }
  );

  fastify.patch(
    "/api/v1/patients/:id/care-interruptions/:intId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a care interruption",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            intId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            startDate: { type: "string", format: "date" },
            endDate: { type: ["string", "null"], format: "date" },
            notes: { type: ["string", "null"] },
            type: {
              type: "string",
              enum: [
                "KRANKENHAUS",
                "REHABILITATION",
                "KURZZEITPFLEGE",
                "URLAUB_KLIENT",
                "SONSTIGES",
              ],
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id, intId } = request.params as { id: string; intId: string };
        const tenantId = (request.user as any).tenantId;
        const { startDate, endDate, notes, type } = request.body as {
          startDate?: string;
          endDate?: string | null;
          notes?: string | null;
          type?: string;
        };

        const service = new CareInterruptionsService(tenantId);
        const interruption = await service.update(intId, id, {
          startDate,
          endDate,
          notes,
          type: type as any,
        });

        if (!interruption) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Interruption not found",
            },
          });
        }

        return reply.code(200).send({
          data: interruption,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update interruption",
          },
        });
      }
    }
  );

  fastify.delete(
    "/api/v1/patients/:id/care-interruptions/:intId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete a care interruption",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            intId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id, intId } = request.params as { id: string; intId: string };
        const tenantId = (request.user as any).tenantId;

        const service = new CareInterruptionsService(tenantId);
        const deleted = await service.delete(intId, id);

        if (!deleted) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Interruption not found",
            },
          });
        }

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete interruption",
          },
        });
      }
    }
  );
}
