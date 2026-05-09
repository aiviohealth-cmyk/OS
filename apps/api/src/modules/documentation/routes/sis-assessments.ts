import type { FastifyRequest, FastifyReply } from "fastify";
import { SisAssessmentsService } from "../services/sis-assessments.js";
import {
  CreateSisAssessmentSchema,
  UpdateSisAssessmentSchema,
} from "../schemas/index.js";

export async function registerSisAssessmentRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/sis-assessments",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const service = new SisAssessmentsService(tenantId);
        const entries = await service.findByPatientId(patientId);

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to list SIS assessments",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/patients/:patientId/sis-assessments",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const { patientId } = request.params as { patientId: string };

        const data = {
          ...CreateSisAssessmentSchema.parse(request.body),
          patientId,
        };

        const service = new SisAssessmentsService(tenantId);
        const entry = await service.create(data, userId);

        return reply.code(201).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to create SIS assessment",
          },
        });
      }
    },
  );

  fastify.get(
    "/api/v1/sis-assessments/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new SisAssessmentsService(tenantId);
        const entry = await service.findById(id);

        if (!entry) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "SIS assessment not found",
            },
          });
        }

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "FETCH_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to fetch SIS assessment",
          },
        });
      }
    },
  );

  fastify.patch(
    "/api/v1/sis-assessments/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const data = UpdateSisAssessmentSchema.parse(request.body);

        const service = new SisAssessmentsService(tenantId);
        const entry = await service.update(id, data);

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to update SIS assessment",
          },
        });
      }
    },
  );
}
