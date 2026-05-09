import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createReleasableTenantDb } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { TiEinrichtungService } from "../services/ti-einrichtung.service.js";
import { TiStatusUpdateSchema } from "../schemas/index.js";

const svc = new TiEinrichtungService();

export async function registerTiStatusRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  /**
   * GET /api/v1/ti/status
   * Returns the TI onboarding status for the caller's Einrichtung.
   */
  fastify.get(
    "/api/v1/ti/status",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const status = await svc.getStatus(db, tenantId);
        return reply
          .code(200)
          .send({ data: status ?? { onboardingStatus: "not_started" } });
      } finally {
        await release();
      }
    },
  );

  /**
   * PATCH /api/v1/ti/status
   * Update SMC-B / KIM status fields. Used by admin flows and automated onboarding callbacks.
   */
  fastify.patch(
    "/api/v1/ti/status",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const body = TiStatusUpdateSchema.parse(request.body);
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const updated = await svc.upsertStatus(db, tenantId, body);
        return reply.code(200).send({ data: updated });
      } finally {
        await release();
      }
    },
  );
}
