// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { billingClaimsService } from "../services/billing-claims.js";
import { billingPeriodsService } from "../services/billing-periods.js";

/**
 * GET /v1/billing/dashboard
 * Returns dashboard KPIs for billing overview
 */
export async function billingDashboardRoutes(fastify: FastifyInstance) {
  fastify.get<{ Querystring: { year: string; month: string } }>(
    "/v1/billing/dashboard",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get billing dashboard KPIs",
        tags: ["Billing"],
        querystring: {
          type: "object",
          required: ["year", "month"],
          properties: {
            year: { type: "string" },
            month: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const { year, month } = request.query;
      const yearNum = Number.parseInt(year, 10);
      const monthNum = Number.parseInt(month, 10);

      if (Number.isNaN(yearNum) || Number.isNaN(monthNum)) {
        return reply.status(400).send({ error: "Invalid year or month" });
      }

      try {
        // Get period ID for the year/month
        const periodId = `${yearNum}-${String(monthNum).padStart(2, "0")}`;

        // Get all claims for this period
        const claims = await billingClaimsService.listClaims(tenantId, {
          billingPeriodId: periodId,
          limit: 1000,
          offset: 0,
        });

        // Calculate KPIs
        const openClaims = claims.filter(
          (c) => c.status === "draft" || c.status === "validated"
        ).length;
        const errorRate =
          claims.filter((c) => c.status === "rejected").length / (claims.length || 1);
        const awaitingCassettes = claims.filter((c) => c.status === "submitted").length;
        const rejectedCount = claims.filter((c) => c.status === "rejected").length;

        return reply.send({
          openClaims,
          errorRate,
          awaitingCassettes,
          rejectedCount,
        });
      } catch (error) {
        // Return default values on error to prevent UI crash
        return reply.send({
          openClaims: 0,
          errorRate: 0,
          awaitingCassettes: 0,
          rejectedCount: 0,
        });
      }
    }
  );
}
