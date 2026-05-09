import type { FastifyRequest, FastifyReply } from "fastify";
import { AnnexService } from "../services/annex.js";

export async function registerConsentGateRoutes(fastify: any) {
  // GET /api/v1/clients/:id/consent-status
  fastify.get(
    "/api/v1/clients/:id/consent-status",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get DSGVO annex consent status for a client (patient)",
        tags: ["DSGVO"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const svc = new AnnexService(tenantId);
        const status = await svc.getConsentStatus(id);

        return reply.code(200).send({ data: status });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to get consent status",
          },
        });
      }
    },
  );

  // GET /api/v1/clients/:id/can-start-voice
  fastify.get(
    "/api/v1/clients/:id/can-start-voice",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Check whether a client has consented to voice recordings (Annex A + C required)",
        tags: ["DSGVO"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const svc = new AnnexService(tenantId);
        const result = await svc.canStartVoice(id);

        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to evaluate voice gate",
          },
        });
      }
    },
  );

  // GET /api/v1/clients/:id/can-upload-photo
  fastify.get(
    "/api/v1/clients/:id/can-upload-photo",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Check whether a client has consented to photo uploads (Annex B required)",
        tags: ["DSGVO"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const svc = new AnnexService(tenantId);
        const result = await svc.canUploadPhoto(id);

        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to evaluate photo gate",
          },
        });
      }
    },
  );
}
