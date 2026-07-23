import { createReleasableTenantDb } from "@orai/db";
import type { TenantId } from "@orai/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { SmtpKimAdapter } from "../gateway/smtp-kim.adapter.js";
import { StubTiGatewayAdapter, TiGatewayNotConfiguredError } from "../gateway/stub.adapter.js";
import type { TiGatewayAdapter } from "../gateway/ti-gateway.interface.js";
import { KimSendSchema } from "../schemas/index.js";
import { KimService } from "../services/kim.service.js";

function getGateway(): TiGatewayAdapter {
  if (process.env["KIM_SMTP_HOST"] || process.env["KIM_GATEWAY_PROVIDER"]) {
    return new SmtpKimAdapter();
  }
  return new StubTiGatewayAdapter();
}

const svc = new KimService(getGateway());

export async function registerKimRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  /**
   * GET /api/v1/ti/kim/inbox
   * Returns locally stored inbound KIM messages.
   */
  fastify.get(
    "/api/v1/ti/kim/inbox",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const nachrichten = await svc.getInbox(db, tenantId);
        return reply.code(200).send({ data: nachrichten });
      } finally {
        await release();
      }
    }
  );

  /**
   * GET /api/v1/ti/kim/sent
   * Returns locally stored outbound KIM messages (Postausgang).
   */
  fastify.get("/api/v1/ti/kim/sent", auth, async (request: FastifyRequest, reply: FastifyReply) => {
    const tenantId = (request.user as any).tenantId as TenantId;
    const { db, release } = createReleasableTenantDb(tenantId);
    try {
      const nachrichten = await svc.getSent(db, tenantId);
      return reply.code(200).send({ data: nachrichten });
    } finally {
      await release();
    }
  });

  /**
   * POST /api/v1/ti/kim/inbox/sync
   * Pull new messages from the gateway into local store.
   * Returns 503 until a real gateway partner is configured.
   */
  fastify.post(
    "/api/v1/ti/kim/inbox/sync",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const synced = await svc.syncInbox(db, tenantId);
        return reply.code(200).send({ data: { synced: synced.length } });
      } catch (err) {
        if (err instanceof TiGatewayNotConfiguredError) {
          return reply.code(503).send({
            error: { code: err.code, message: err.message },
          });
        }
        if (err instanceof Error && err.message.startsWith("KIM_ADRESSE_FEHLT")) {
          return reply.code(422).send({
            error: { code: "KIM_ADRESSE_FEHLT", message: err.message },
          });
        }
        throw err;
      } finally {
        await release();
      }
    }
  );

  /**
   * POST /api/v1/ti/kim/send
   * Send a KIM message to a recipient.
   * Returns 503 until a real gateway partner is configured.
   */
  fastify.post(
    "/api/v1/ti/kim/send",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const body = KimSendSchema.parse(request.body);
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const result = await svc.sendNachricht(db, tenantId, body);
        return reply.code(202).send({ data: result });
      } catch (err) {
        if (err instanceof TiGatewayNotConfiguredError) {
          return reply.code(503).send({
            error: { code: err.code, message: err.message },
          });
        }
        if (err instanceof Error && err.message.startsWith("KIM_ADRESSE_FEHLT")) {
          return reply.code(422).send({
            error: { code: "KIM_ADRESSE_FEHLT", message: err.message },
          });
        }
        throw err;
      } finally {
        await release();
      }
    }
  );
}
