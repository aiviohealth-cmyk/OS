import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import type { TenantId } from "@aivio/db";
import { PflegebudgetService } from "../services/PflegebudgetService.js";

export async function registerPflegebudgetsRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  // GET /v1/leistungsplanung/patients/:patientId/budget
  fastify.get(
    "/api/v1/leistungsplanung/patients/:patientId/budget",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { patientId } = request.params as { patientId: string };
      const { monat } = request.query as { monat?: string };

      const svc = new PflegebudgetService(tenantId);
      try {
        const overview = await svc.getBudgetOverview(patientId, monat);
        return reply.code(200).send({ data: overview });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Budget calculation failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 500;
        return reply
          .code(code)
          .send({ error: { code: "BUDGET_ERROR", message: msg } });
      }
    },
  );
}
