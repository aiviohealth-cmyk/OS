import type { FastifyRequest, FastifyReply } from "fastify";
import { PatientCarePeriodsService } from "../services/patient-care-periods.js";

export async function registerPatientCarePeriodsRoutes(fastify: any) {
  // GET /api/v1/patients/:id/care-periods - List care periods for a patient
  fastify.get(
    "/api/v1/patients/:id/care-periods",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List care periods for a patient",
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

        const service = new PatientCarePeriodsService(tenantId);
        const periods = await service.listByPatientId(id);

        return reply.code(200).send({
          data: periods,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list care periods",
          },
        });
      }
    }
  );

  // POST /api/v1/patients/:id/care-periods - Create new care period
  fastify.post(
    "/api/v1/patients/:id/care-periods",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new care period for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["startDate"],
          properties: {
            startDate: { type: "string", format: "date" },
            endDate: { type: ["string", "null"], format: "date" },
            reasonForInterruption: { type: ["string", "null"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const { startDate, endDate, reasonForInterruption } = request.body as {
          startDate: string;
          endDate?: string | null;
          reasonForInterruption?: string | null;
        };

        const service = new PatientCarePeriodsService(tenantId);
        const period = await service.create(id, {
          startDate,
          endDate,
          reasonForInterruption,
        });

        return reply.code(201).send({
          data: period,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create care period",
          },
        });
      }
    }
  );

  // PATCH /api/v1/patients/:id/care-periods/:periodId - Update care period
  fastify.patch(
    "/api/v1/patients/:id/care-periods/:periodId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a care period",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            periodId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            startDate: { type: "string", format: "date" },
            endDate: { type: ["string", "null"], format: "date" },
            reasonForInterruption: { type: ["string", "null"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, periodId } = request.params as {
          id: string;
          periodId: string;
        };
        const { startDate, endDate, reasonForInterruption } = request.body as {
          startDate?: string;
          endDate?: string | null;
          reasonForInterruption?: string | null;
        };

        const service = new PatientCarePeriodsService(tenantId);
        const period = await service.update(periodId, id, {
          startDate,
          endDate,
          reasonForInterruption,
        });

        if (!period) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Care period not found",
            },
          });
        }

        return reply.code(200).send({
          data: period,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update care period",
          },
        });
      }
    }
  );
}
