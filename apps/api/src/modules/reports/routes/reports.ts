// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { setHoldingContext } from "../../../middleware/tenant-context.js";
import { holdingsService } from "../../holdings/services/holdings.js";
import { revenueReportService } from "../services/revenue-report.js";

export async function reportsRoutes(fastify: FastifyInstance) {
  // GET /v1/reports/revenue-forecast?holdingId=:id&period=YYYY-MM
  fastify.get<{ Querystring: { holdingId: string; period: string } }>(
    "/v1/reports/revenue-forecast",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Consolidated revenue forecast for a tenant group",
        tags: ["Reports"],
        querystring: {
          type: "object",
          required: ["holdingId", "period"],
          properties: {
            holdingId: { type: "string" },
            period: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
          },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { holdingId, period } = request.query;

        const membership = await holdingsService.getUserMembership(user.id, holdingId);
        if (!membership) return reply.status(403).send({ error: "Not a group member" });

        await setHoldingContext(holdingId, user.id);

        const report = await revenueReportService.revenueForecast(holdingId, period);
        return reply.send(report);
      },
    }
  );

  // GET /v1/reports/kpis?holdingId=:id
  fastify.get<{ Querystring: { holdingId: string } }>("/v1/reports/kpis", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "KPI summary for a tenant group",
      tags: ["Reports"],
      querystring: {
        type: "object",
        required: ["holdingId"],
        properties: {
          holdingId: { type: "string" },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const { holdingId } = request.query;

      const membership = await holdingsService.getUserMembership(user.id, holdingId);
      if (!membership) return reply.status(403).send({ error: "Not a group member" });

      await setHoldingContext(holdingId, user.id);

      const kpis = await revenueReportService.kpis(holdingId);
      return reply.send(kpis);
    },
  });
}

