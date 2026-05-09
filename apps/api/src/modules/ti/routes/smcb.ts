import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createReleasableTenantDb } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { TiEinrichtungService } from "../services/ti-einrichtung.service.js";
import {
  SmcbAntragCreateSchema,
  SmcbAntragUpdateSchema,
} from "../schemas/index.js";

const svc = new TiEinrichtungService();

export async function registerSmcbRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  /**
   * GET /api/v1/ti/smcb/antraege
   * List all SMC-B applications for this Einrichtung.
   */
  fastify.get(
    "/api/v1/ti/smcb/antraege",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const antraege = await svc.listAntraege(db, tenantId);
        return reply.code(200).send({ data: antraege });
      } finally {
        await release();
      }
    },
  );

  /**
   * POST /api/v1/ti/smcb/antraege
   * Start a new SMC-B application process (D-Trust or medisign).
   */
  fastify.post(
    "/api/v1/ti/smcb/antraege",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const body = SmcbAntragCreateSchema.parse(request.body);
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const antrag = await svc.createAntrag(db, tenantId, body);
        return reply.code(201).send({ data: antrag });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Fehler beim Erstellen des Antrags";
        return reply
          .code(422)
          .send({ error: { code: "ANTRAG_CREATE_FAILED", message } });
      } finally {
        await release();
      }
    },
  );

  /**
   * PATCH /api/v1/ti/smcb/antraege/:antragId
   * Update application status, reference number, or notes.
   */
  fastify.patch(
    "/api/v1/ti/smcb/antraege/:antragId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { antragId } = request.params as { antragId: string };
      const body = SmcbAntragUpdateSchema.parse(request.body);
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const updated = await svc.updateAntrag(db, tenantId, antragId, body);
        if (!updated) {
          return reply.code(404).send({
            error: {
              code: "ANTRAG_NOT_FOUND",
              message: "Antrag nicht gefunden",
            },
          });
        }
        return reply.code(200).send({ data: updated });
      } finally {
        await release();
      }
    },
  );
}
