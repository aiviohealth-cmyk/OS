import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { SessionService } from "../services/session.service.js";
import {
  SessionStartSchema,
  SessionStopSchema,
  SessionTranscriptionSchema,
  SessionReleaseSchema,
  SessionSyncSchema,
} from "../schemas/index.js";
import type { TenantId } from "@aivio/db";

export async function registerSessionRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  // POST /api/v1/sessions/start
  fastify.post(
    "/api/v1/sessions/start",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const staffId = (request.user as any).sub as string;
        const body = SessionStartSchema.parse(request.body);

        const service = new SessionService(tenantId);
        const session = await service.start(body, staffId);

        return reply.code(201).send({ data: session });
      } catch (error) {
        return reply.code(422).send({
          error: {
            code: "SESSION_START_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to start session",
          },
        });
      }
    },
  );

  // POST /api/v1/sessions/:id/stop
  fastify.post(
    "/api/v1/sessions/:id/stop",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const staffId = (request.user as any).sub as string;
        const { id } = request.params as { id: string };
        const body = SessionStopSchema.parse(request.body);

        const service = new SessionService(tenantId);
        const session = await service.stop(id, body, staffId);

        return reply.code(200).send({ data: session });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to stop session";
        const statusCode = message.includes("not found")
          ? 404
          : message.includes("not active")
            ? 409
            : 422;
        return reply
          .code(statusCode)
          .send({ error: { code: "SESSION_STOP_ERROR", message } });
      }
    },
  );

  // GET /api/v1/sessions/:id
  fastify.get(
    "/api/v1/sessions/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const { id } = request.params as { id: string };

        const service = new SessionService(tenantId);
        const session = await service.get(id);

        if (!session)
          return reply
            .code(404)
            .send({
              error: { code: "NOT_FOUND", message: "Session not found" },
            });

        return reply.code(200).send({ data: session });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SESSION_GET_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to get session",
          },
        });
      }
    },
  );

  // POST /api/v1/sessions/:id/transcription
  fastify.post(
    "/api/v1/sessions/:id/transcription",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const staffId = (request.user as any).sub as string;
        const { id } = request.params as { id: string };
        const body = SessionTranscriptionSchema.parse(request.body);

        const service = new SessionService(tenantId);
        const chunk = await service.addTranscription(id, body, staffId);

        return reply.code(201).send({ data: chunk });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to add transcription";
        const statusCode = message.includes("not found")
          ? 404
          : message.includes("released")
            ? 409
            : 422;
        return reply
          .code(statusCode)
          .send({ error: { code: "TRANSCRIPTION_ERROR", message } });
      }
    },
  );

  // POST /api/v1/sessions/:id/release
  fastify.post(
    "/api/v1/sessions/:id/release",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const staffId = (request.user as any).sub as string;
        const { id } = request.params as { id: string };
        const body = SessionReleaseSchema.parse(request.body);

        const service = new SessionService(tenantId);
        const result = await service.release(id, body, staffId);

        return reply.code(200).send({ data: result });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to release session";
        const statusCode = message.includes("not found")
          ? 404
          : message.includes("already released")
            ? 409
            : 422;
        return reply
          .code(statusCode)
          .send({ error: { code: "SESSION_RELEASE_ERROR", message } });
      }
    },
  );

  // POST /api/v1/sessions/sync  — offline queue sync
  fastify.post(
    "/api/v1/sessions/sync",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const staffId = (request.user as any).sub as string;
        const body = SessionSyncSchema.parse(request.body);

        const service = new SessionService(tenantId);
        const results = await service.sync(body.sessions, staffId);

        return reply.code(200).send({ data: results });
      } catch (error) {
        return reply.code(422).send({
          error: {
            code: "SESSION_SYNC_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to sync sessions",
          },
        });
      }
    },
  );
}
