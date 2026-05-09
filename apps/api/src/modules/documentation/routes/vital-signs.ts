import type { FastifyRequest, FastifyReply } from "fastify";
import { VitalSignsService } from "../services/vital-signs.js";
import {
  CreateVitalSignSchema,
  UpdateVitalSignSchema,
  VitalSignBulkSyncSchema,
  SetVitalSignThresholdSchema,
} from "../schemas/index.js";

export async function registerVitalSignRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { from, to, metrics } = request.query as Record<string, string>;

        const service = new VitalSignsService(tenantId);
        const entries = await service.findByPatientId(patientId, {
          from,
          to,
          metrics: metrics?.split(","),
        });

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to list vital signs",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/patients/:patientId/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const { patientId } = request.params as { patientId: string };

        const data = {
          ...CreateVitalSignSchema.parse(request.body),
          patientId,
        };

        const service = new VitalSignsService(tenantId);
        const entry = await service.create(data, userId);

        return reply.code(201).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to create vital sign",
          },
        });
      }
    },
  );

  fastify.get(
    "/api/v1/vital-signs/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new VitalSignsService(tenantId);
        const entry = await service.findById(id);

        if (!entry) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Vital sign not found",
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
                : "Failed to fetch vital sign",
          },
        });
      }
    },
  );

  fastify.patch(
    "/api/v1/vital-signs/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const data = UpdateVitalSignSchema.parse(request.body);

        const service = new VitalSignsService(tenantId);
        const entry = await service.update(id, data);

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to update vital sign",
          },
        });
      }
    },
  );

  fastify.delete(
    "/api/v1/vital-signs/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new VitalSignsService(tenantId);
        await service.delete(id);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to delete vital sign",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/sync/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = VitalSignBulkSyncSchema.parse(request.body);

        const service = new VitalSignsService(tenantId);
        const result = await service.bulkSync(data.entries);

        return reply.code(200).send(result);
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SYNC_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to sync vital signs",
          },
        });
      }
    },
  );

  fastify.get(
    "/api/v1/sync/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { after } = request.query as { after: string };

        if (!after) {
          return reply.code(400).send({
            error: {
              code: "INVALID_PARAMS",
              message: "Query parameter 'after' (ISO timestamp) is required",
            },
          });
        }

        const service = new VitalSignsService(tenantId);
        const entries = await service.getDeltaSync(new Date(after));

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELTA_SYNC_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to fetch delta sync",
          },
        });
      }
    },
  );

  fastify.get(
    "/api/v1/patients/:patientId/vital-signs/thresholds",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const service = new VitalSignsService(tenantId);
        const thresholds = await service.getThresholds(patientId);

        return reply.code(200).send({ data: thresholds });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "THRESHOLDS_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to fetch thresholds",
          },
        });
      }
    },
  );

  fastify.put(
    "/api/v1/patients/:patientId/vital-signs/thresholds",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const data = SetVitalSignThresholdSchema.parse(request.body);

        const service = new VitalSignsService(tenantId);
        const threshold = await service.setThreshold(
          patientId,
          data.metric,
          data.minValue,
          data.maxValue,
        );

        return reply.code(200).send({ data: threshold });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SET_THRESHOLD_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to set threshold",
          },
        });
      }
    },
  );
}
