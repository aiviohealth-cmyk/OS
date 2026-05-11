import type { FastifyInstance } from "fastify";
import { MultiYearKpiSchema } from "../schemas/multi-year-kpi.schema.js";
import { KpiService } from "../services/kpi.service.js";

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
          200: MultiYearKpiSchema,
          400: {
            type: "object",
            properties: { error: { type: "string" } },
          },
        },
      },
    },
    async (request, reply) => {
      const { kpi } = request.params as { kpi: string };
      const { startYear, endYear } = request.query as { startYear: number; endYear: number };

      if (startYear > endYear) {
        return reply.status(400).send({ error: "startYear must be less than or equal to endYear" });
      }

      const data = await kpiService.getMultiYearKpi(kpi, startYear, endYear);
      return data;
    }
  );
}

export default multiYearKpiRoutes;
