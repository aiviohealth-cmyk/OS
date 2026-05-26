import type { FastifyInstance } from "fastify";
import { KpiService } from "../services/kpi.service.js";

// Plain JSON Schema required by Fastify/AJV serializer — Zod schemas cause startup crash.
const multiYearKpiJsonSchema = {
  type: "object",
  properties: {
    kpi: { type: "string" },
    years: {
      type: "array",
      items: {
        type: "object",
        properties: {
          year: { type: "number" },
          value: { type: "number" },
        },
        required: ["year", "value"],
      },
    },
  },
  required: ["kpi", "years"],
} as const;

const kpiService = new KpiService();

async function multiYearKpiRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/multi-year-kpi/:kpi",
    {
      schema: {
        description: "Get multi-year KPI data for trend analysis",
        tags: ["reporting"],
        params: {
          type: "object",
          properties: {
            kpi: { type: "string" },
          },
          required: ["kpi"],
        },
        querystring: {
          type: "object",
          properties: {
            startYear: { type: "number" },
            endYear: { type: "number" },
          },
          required: ["startYear", "endYear"],
        },
        response: {
          200: multiYearKpiJsonSchema,
          400: {
            type: "object",
            properties: { error: { type: "string" } },
          },
        },
      },
    },
    async (request, reply) => {
      const { kpi } = request.params as { kpi: string };
      const { startYear, endYear } = request.query as {
        startYear: number;
        endYear: number;
      };

      if (startYear > endYear) {
        return reply.status(400).send({ error: "startYear must be less than or equal to endYear" });
      }

      const data = await kpiService.getMultiYearKpi(kpi, startYear, endYear);
      return data;
    }
  );
}

export default multiYearKpiRoutes;
