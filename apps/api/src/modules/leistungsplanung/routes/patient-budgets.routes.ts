import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import type { TenantId } from "@aivio/db";
import { BudgetService } from "../services/budget.service.js";

export async function registerPatientBudgetsRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  // GET /api/v1/patients/:id/budget-summary
  fastify.get(
    "/api/v1/patients/:id/budget-summary",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id: patientId } = request.params as { id: string };
      const { year, month } = request.query as {
        year?: string;
        month?: string;
      };

      if (!year || !month) {
        return reply.code(400).send({
          error: {
            code: "MISSING_PARAMS",
            message: "year and month are required",
          },
        });
      }

      const yearNum = Number.parseInt(year, 10);
      const monthNum = Number.parseInt(month, 10);

      if (
        Number.isNaN(yearNum) ||
        Number.isNaN(monthNum) ||
        yearNum < 2000 ||
        yearNum > 2100 ||
        monthNum < 1 ||
        monthNum > 12
      ) {
        return reply.code(400).send({
          error: { code: "INVALID_PARAMS", message: "Invalid year or month" },
        });
      }

      try {
        const service = new BudgetService(tenantId);
        const snapshot = await service.getBudgetSnapshot(patientId, yearNum, monthNum);

        return reply.code(200).send({
          pflegegrad: snapshot.pflegegrad,
          sgbXi36: snapshot.sgbXi36,
          sgbXi45b: snapshot.sgbXi45b,
          privateCopay: snapshot.privateCopay,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Budget calculation failed";
        return reply.code(500).send({ error: { code: "BUDGET_ERROR", message: msg } });
      }
    }
  );
}
