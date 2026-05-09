import type { FastifyRequest, FastifyReply } from "fastify";
import { VoiceProcessor } from "../services/voice-processor.js";
import { IngestProcessor } from "../services/ingest-processor.js";
import {
  VoiceDocumentRequestSchema,
  VoiceDocumentConfirmSchema,
  VoiceIngestRequestSchema,
} from "../schemas/index.js";
<<<<<<< HEAD
import { CircuitOpenError, anthropicCircuitBreaker } from "../services/circuit-breaker.js";
=======
>>>>>>> develop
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
<<<<<<< HEAD
        if (error instanceof CircuitOpenError) {
          return reply
            .code(503)
            .send({ error: { code: "NLP_CIRCUIT_OPEN", message: error.message } });
        }
        const message = error instanceof Error ? error.message : "Voice processing failed";
        const code = message.includes("STT service")
          ? "STT_UNAVAILABLE"
          : message.includes("ANTHROPIC") || message.includes("timeout")
            ? "NLP_UNAVAILABLE"
            : "VOICE_PROCESS_ERROR";
=======
        const message = error instanceof Error ? error.message : "Voice processing failed";
        const code = message.includes("STT service")
          ? "STT_UNAVAILABLE"
          : message.includes("ANTHROPIC")
            ? "NLP_UNAVAILABLE"
            : "VOICE_PROCESS_ERROR";

>>>>>>> develop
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
          return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Draft not found" } });
        }

        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "FETCH_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch draft",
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
        const confirmed = await processor.confirmDraft(tenantId, draftId, userId, body.overrides);

        return reply.code(200).send({ data: confirmed });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to confirm draft";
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

<<<<<<< HEAD
  // GET /api/v1/voice/status — circuit breaker state for frontend fallback UI
  fastify.get(
    "/api/v1/voice/status",
    { onRequest: [fastify.authenticate] },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const { state, failureCount, lastFailureAt } = anthropicCircuitBreaker.getStatus();
      return reply.code(200).send({
        data: {
          nlp: {
            available: state !== "open",
            circuitState: state,
            fallbackMode: state === "open",
            failureCount,
            lastFailureAt: lastFailureAt?.toISOString() ?? null,
          },
        },
      });
    }
  );

=======
>>>>>>> develop
  // POST /api/v1/voice/ingest — Phase 2: ingest pre-processed transcription from on-device pipeline
  // DSGVO: no audio accepted here — only structured text output from Whisper + pyannote on phone
  fastify.post(
    "/api/v1/voice/ingest",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const body = VoiceIngestRequestSchema.parse(request.body);

        const processor = new IngestProcessor();
        const result = await processor.ingest(tenantId, body);

        const statusCode = result.compliance.valid ? 201 : 202;
        return reply.code(statusCode).send({ data: result });
      } catch (error) {
<<<<<<< HEAD
        if (error instanceof CircuitOpenError) {
          return reply
            .code(503)
            .send({ error: { code: "NLP_CIRCUIT_OPEN", message: error.message } });
        }
        const message = error instanceof Error ? error.message : "Voice ingest failed";
        const code =
          message.includes("ANTHROPIC") || message.includes("timeout")
            ? "NLP_UNAVAILABLE"
            : "INGEST_ERROR";
=======
        const message = error instanceof Error ? error.message : "Voice ingest failed";
        const code = message.includes("ANTHROPIC") ? "NLP_UNAVAILABLE" : "INGEST_ERROR";
>>>>>>> develop
        return reply.code(422).send({ error: { code, message } });
      }
    }
  );
}
