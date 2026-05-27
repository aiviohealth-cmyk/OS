// @ts-nocheck
import type { FastifyReply, FastifyRequest } from "fastify";
import { DashboardService } from "./service.js";
import type { DashboardQueryParams } from "./types.js";

export async function registerDashboardRoutes(fastify: any) {
  // CMO Executive Dashboard
  fastify.get<{ Querystring: DashboardQueryParams }>(
    "/api/v1/dashboards/cmo/executive",
    {
      schema: {
        description: "CMO Executive Dashboard with key PLG metrics",
        tags: ["dashboards"],
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string", description: "ISO 8601 date" },
            endDate: { type: "string", description: "ISO 8601 date" },
            tenantId: { type: "string" },
          },
        },
        response: {
          200: {
            description: "CMO Executive Dashboard",
            type: "object",
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const dashboard = await DashboardService.getCMOExecutiveDashboard(tenantId, request.query);
      return reply.send(dashboard);
    }
  );

  // MarketingAnalyst Funnel Dashboard
  fastify.get<{ Querystring: DashboardQueryParams }>(
    "/api/v1/dashboards/analyst/funnel",
    {
      schema: {
        description: "MarketingAnalyst Funnel & Cohort Dashboard",
        tags: ["dashboards"],
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string" },
            endDate: { type: "string" },
            tenantId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const dashboard = await DashboardService.getFunnelDashboard(tenantId, request.query);
      return reply.send(dashboard);
    }
  );

  // Product Insights Dashboard
  fastify.get<{ Querystring: DashboardQueryParams }>(
    "/api/v1/dashboards/product/insights",
    {
      schema: {
        description: "Product/CTO Insights Dashboard (errors, device, API adoption)",
        tags: ["dashboards"],
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string" },
            endDate: { type: "string" },
            tenantId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const dashboard = await DashboardService.getProductInsightsDashboard(tenantId, request.query);
      return reply.send(dashboard);
    }
  );

  // Flexible Timeseries Endpoint
  fastify.get<{
    Params: { metric: string };
    Querystring: DashboardQueryParams & { period?: string };
  }>(
    "/api/v1/dashboards/metrics/timeseries/:metric",
    {
      schema: {
        description: "Flexible timeseries endpoint for any PLG metric",
        tags: ["dashboards"],
        params: {
          type: "object",
          properties: {
            metric: {
              type: "string",
              enum: ["activation_rate", "ttf_median", "self_serve_share"],
            },
          },
          required: ["metric"],
        },
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string" },
            endDate: { type: "string" },
            period: { type: "string", enum: ["day", "week", "month"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const { metric } = request.params;
      const period = (request.query.period || "day") as "day" | "week" | "month";

      const timeseries = await DashboardService.getTimeseries(
        metric,
        tenantId,
        period,
        request.query
      );
      return reply.send(timeseries);
    }
  );

  // Client Assessments (for caregiver banner)
  fastify.get<{ Params: { clientId: string } }>(
    "/api/v1/clients/:clientId/assessments",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      const { clientId } = request.params;

      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      try {
        const data = await DashboardService.getClientAssessments(tenantId, clientId);
        return reply.send(data);
      } catch (error) {
        console.error("Error fetching client assessments:", error);
        return reply.status(500).send({ error: "Failed to fetch client assessments" });
      }
    }
  );

  // Risk Cockpit - Assessment Due Status Dashboard
  fastify.get(
    "/api/v1/dashboards/risk-cockpit",
    {
      schema: {
        description: "Risk Cockpit: Assessment due status overview for all patients",
        tags: ["dashboards"],
        response: {
          200: {
            description: "Risk Cockpit with assessment due statuses",
            type: "object",
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const cockpit = await DashboardService.getRiskCockpit(tenantId);
      return reply.send(cockpit);
    }
  );

  // Health Check
  fastify.get("/api/v1/dashboards/health", (_request, reply) => {
    return reply.send({ status: "ok", timestamp: new Date().toISOString() });
  });
}
