// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { PflegebudgetService } from "../services/pflegebudget.js";

export async function pflegebudgetsRoutes(fastify: FastifyInstance) {
  // GET /v1/kv/patients/:patientId/pflegebudgets?year=2024&month=5
  fastify.get(
    "/v1/kv/patients/:patientId/pflegebudgets",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId } = request.params as { patientId: string };
      const query = request.query as Record<string, string>;

      const now = new Date();
      const year = Number(query.year) || now.getFullYear();
      const month = Number(query.month) || now.getMonth() + 1;

      if (month < 1 || month > 12) {
        return reply
          .status(400)
          .send({ error: "month muss zwischen 1 und 12 liegen" });
      }

      try {
        const svc = new PflegebudgetService(tenantId);
        const summary = await svc.getForPatient(patientId, year, month);
        return reply.send(summary);
      } catch (error) {
        if (String(error).includes("nicht gefunden")) {
          return reply.status(404).send({ error: String(error) });
        }
        return reply.status(500).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/pflegebudgets/limits?pflegeGrad=pg3
  // Static lookup of budget limits for a Pflegegrad (no auth needed for UI pre-fill)
  fastify.get(
    "/v1/kv/pflegebudgets/limits",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { pflegeGrad } = request.query as { pflegeGrad?: string };
      if (!pflegeGrad) {
        return reply.status(400).send({ error: "pflegeGrad ist erforderlich" });
      }

      const limits = PflegebudgetService.getBudgetLimits(pflegeGrad);
      return reply.send({ pflegeGrad, ...limits });
    },
  );
}
