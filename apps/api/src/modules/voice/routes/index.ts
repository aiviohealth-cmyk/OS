import type { FastifyRequest, FastifyReply } from "fastify";
import { VoiceProcessor } from "../services/voice-processor.js";
import {
  VoiceDocumentRequestSchema,
  VoiceDocumentConfirmSchema,
} from "../schemas/index.js";
import type { TenantId } from "@aivio/db";

export async function registerVoiceRoutes(fastify: any) {
  // POST /api/v1/voice/document — transcribe audio and create draft documentation
  fastify.post(
    "/api/v1/voice/document",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const body = VoiceDocumentRequestSchema.parse(request.body);

        const processor = new VoiceProcessor();
        const result = await processor.process(tenantId, body);

        const statusCode = result.compliance.valid ? 201 : 202;
        return reply.code(statusCode).send({ data: result });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Voice processing failed";
        const code = message.includes("STT service")
          ? "STT_UNAVAILABLE"
          : message.includes("ANTHROPIC")
          ? "NLP_UNAVAILABLE"
          : "VOICE_PROCESS_ERROR";

        return reply.code(422).send({ error: { code, message } });
      }
    }
  );

  // GET /api/v1/voice/document/:draftId — fetch draft for display / editing
  fastify.get(
    "/api/v1/voice/document/:draftId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const { draftId } = request.params as { draftId: string };

        const processor = new VoiceProcessor();
        const result = await processor.getDraft(tenantId, draftId);

        if (!result) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Draft not found" } });
        }

        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "FETCH_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to fetch draft",
          },
        });
      }
    }
  );

  // PATCH /api/v1/voice/document/:draftId/confirm — confirm draft (with optional corrections)
  fastify.patch(
    "/api/v1/voice/document/:draftId/confirm",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const userId = (request.user as any).sub as string;
        const { draftId } = request.params as { draftId: string };
        const body = VoiceDocumentConfirmSchema.parse(request.body ?? {});

        const processor = new VoiceProcessor();
        const confirmed = await processor.confirmDraft(
          tenantId,
          draftId,
          userId,
          body.overrides
        );

        return reply.code(200).send({ data: confirmed });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to confirm draft";
        const statusCode = message.includes("not found") ? 404 : 400;
        return reply.code(statusCode).send({
          error: {
            code: "CONFIRM_ERROR",
            message,
          },
        });
      }
    }
  );
}
