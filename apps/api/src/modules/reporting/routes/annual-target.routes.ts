import type { FastifyInstance } from "fastify";
import { AnnualTargetSchema, AnnualTargetUpdateSchema } from "../schemas/annual-target.schema.js";
import { KpiService } from "../services/kpi.service.js";

const kpiService = new KpiService();

async function annualTargetRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/annual-targets/:year/:kpi",
    {
      schema: {
        description: "Get annual target for a specific year and KPI",
        tags: ["reporting"],
        params: {
          type: "object",
          properties: {
            year: { type: "number" },
            kpi: { type: "string" },
          },
          required: ["year", "kpi"],
        },
        response: {
          200: AnnualTargetSchema,
          404: {
            type: "object",
            properties: {
              error: { type: "string" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const { year, kpi } = request.params as { year: number; kpi: string };
      const target = await kpiService.getAnnualTarget(year, kpi);

      if (!target) {
        return reply.status(404).send({ error: "Target not found" });
      }

      return target;
    }
  );

  fastify.patch(
    "/annual-targets/:year/:kpi",
    {
      schema: {
        description: "Update current value for an annual target",
        tags: ["reporting"],
        params: {
          type: "object",
          properties: {
            year: { type: "number" },
            kpi: { type: "string" },
          },
          required: ["year", "kpi"],
        },
        body: AnnualTargetUpdateSchema,
        response: {
          200: AnnualTargetSchema,
          404: {
            type: "object",
            properties: {
              error: { type: "string" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const { year, kpi } = request.params as { year: number; kpi: string };
      const update = request.body as { currentValue: number };
      const target = await kpiService.updateAnnualTarget(year, kpi, update);

      if (!target) {
        return reply.status(404).send({ error: "Target not found" });
      }

      return target;
    }
  );
}

export default annualTargetRoutes;
