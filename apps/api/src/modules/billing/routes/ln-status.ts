import type { FastifyInstance } from "fastify";
import { lnStatusService } from "../services/ln-status.js";

export async function lnStatusRoutes(fastify: FastifyInstance) {
  // GET /v1/billing/ln-status?year=YYYY&month=MM
  fastify.get<{ Querystring: { year?: string; month?: string } }>(
    "/v1/billing/ln-status",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Leistungsnachweis-Status: confirmed vs. expected LKs per patient for a billing month",
        tags: ["Billing"],
        querystring: {
          type: "object",
          required: ["year", "month"],
          properties: {
            year: { type: "string", pattern: "^[0-9]{4}$" },
            month: { type: "string", pattern: "^([1-9]|1[0-2])$" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              period: {
                type: "object",
                properties: {
                  year: { type: "integer" },
                  month: { type: "integer" },
                },
              },
              summary: {
                type: "object",
                properties: {
                  ready: { type: "integer" },
                  inProgress: { type: "integer" },
                  incomplete: { type: "integer" },
                },
              },
              patients: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    patientId: { type: "string" },
                    patientName: { type: "string" },
                    confirmedCount: { type: "integer" },
                    expectedCount: { type: "integer" },
                    status: {
                      type: "string",
                      enum: ["ready", "inProgress", "incomplete"],
                    },
                    hasPlausibilityErrors: { type: "boolean" },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const year = Number.parseInt(request.query.year ?? "", 10);
      const month = Number.parseInt(request.query.month ?? "", 10);

      if (
        !year ||
        !month ||
        month < 1 ||
        month > 12 ||
        year < 2000 ||
        year > 2100
      ) {
        return reply
          .status(400)
          .send({ error: "Invalid year or month. Use year=YYYY&month=M." });
      }

      try {
        const result = await lnStatusService.getLnStatus(tenantId, year, month);
        return reply.send(result);
      } catch (error) {
        request.log.error({ err: error }, "Error fetching ln-status");
        return reply.status(500).send({ error: "Internal server error" });
      }
    },
  );
}
