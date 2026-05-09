// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { revenueReportService } from "../services/revenue-report.js";
import { tenantGroupsService } from "../../tenant-groups/services/tenant-groups.js";
import { setGroupContext } from "../../../middleware/tenant-context.js";

export async function reportsRoutes(fastify: FastifyInstance) {
  // GET /v1/reports/revenue-forecast?groupId=:id&period=YYYY-MM
  fastify.get<{ Querystring: { groupId: string; period: string } }>(
    "/v1/reports/revenue-forecast",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Consolidated revenue forecast for a tenant group",
        tags: ["Reports"],
        querystring: {
          type: "object",
          required: ["groupId", "period"],
          properties: {
            groupId: { type: "string" },
            period: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
          },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { groupId, period } = request.query;

        const membership = await tenantGroupsService.getUserMembership(
          user.id,
          groupId,
        );
        if (!membership)
          return reply.status(403).send({ error: "Not a group member" });

        await setGroupContext(groupId, user.id);

        const report = await revenueReportService.revenueForecast(
          groupId,
          period,
        );
        return reply.send(report);
      },
    },
  );

  // GET /v1/reports/kpis?groupId=:id
  fastify.get<{ Querystring: { groupId: string } }>("/v1/reports/kpis", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "KPI summary for a tenant group",
      tags: ["Reports"],
      querystring: {
        type: "object",
        required: ["groupId"],
        properties: {
          groupId: { type: "string" },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const { groupId } = request.query;

      const membership = await tenantGroupsService.getUserMembership(
        user.id,
        groupId,
      );
      if (!membership)
        return reply.status(403).send({ error: "Not a group member" });

      await setGroupContext(groupId, user.id);

      const kpis = await revenueReportService.kpis(groupId);
      return reply.send(kpis);
    },
  });
}
