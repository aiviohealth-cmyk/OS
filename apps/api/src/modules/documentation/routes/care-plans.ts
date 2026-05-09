import type { FastifyRequest, FastifyReply } from "fastify";
import { CarePlansService } from "../services/care-plans.js";
import {
  CreateCarePlanSchema,
  UpdateCarePlanSchema,
  CreateCarePlanItemSchema,
} from "../schemas/index.js";

export async function registerCarePlanRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/care-plans",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const service = new CarePlansService(tenantId);
        const entries = await service.findByPatientId(patientId);

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to list care plans",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/patients/:patientId/care-plans",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const { patientId } = request.params as { patientId: string };

        const data = { ...CreateCarePlanSchema.parse(request.body), patientId };

        const service = new CarePlansService(tenantId);
        const entry = await service.create(data, userId);

        return reply.code(201).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to create care plan",
          },
        });
      }
    },
  );

  fastify.get(
    "/api/v1/care-plans/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new CarePlansService(tenantId);
        const entry = await service.findById(id);

        if (!entry) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Care plan not found",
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
                : "Failed to fetch care plan",
          },
        });
      }
    },
  );

  fastify.patch(
    "/api/v1/care-plans/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const data = UpdateCarePlanSchema.parse(request.body);

        const service = new CarePlansService(tenantId);
        const entry = await service.update(id, data);

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to update care plan",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/care-plans/:id/items",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const data = CreateCarePlanItemSchema.parse(request.body);

        const service = new CarePlansService(tenantId);
        const item = await service.addItem(id, data);

        return reply.code(201).send({ data: item });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "ADD_ITEM_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to add care plan item",
          },
        });
      }
    },
  );

  fastify.delete(
    "/api/v1/care-plans/:id/items/:itemId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, itemId } = request.params as { id: string; itemId: string };

        const service = new CarePlansService(tenantId);
        await service.removeItem(itemId, id);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "REMOVE_ITEM_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to remove care plan item",
          },
        });
      }
    },
  );
}
