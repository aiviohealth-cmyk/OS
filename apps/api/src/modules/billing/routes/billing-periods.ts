import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { billingPeriodsService } from "../services/billing-periods.js";

export async function billingPeriodsRoutes(fastify: FastifyInstance) {
  // GET /v1/billing/periods
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/billing/periods",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List billing periods",
        tags: ["Billing"],
        querystring: {
          type: "object",
          properties: {
            status: {
              type: "string",
              enum: ["open", "closed", "submitted", "accepted", "rejected"],
            },
            limit: { type: "string", default: "100" },
            offset: { type: "string", default: "0" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const periods = await billingPeriodsService.listPeriods(tenantId, {
        status: request.query.status,
        limit: request.query.limit
          ? Number.parseInt(request.query.limit, 10)
          : 100,
        offset: request.query.offset
          ? Number.parseInt(request.query.offset, 10)
          : 0,
      });

      return reply.send(periods);
    },
  );

  // GET /v1/billing/periods/:id
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/periods/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get a specific billing period",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const period = await billingPeriodsService.getPeriod(
        tenantId,
        request.params.id,
      );
      if (!period) {
        return reply.status(404).send({ error: "Period not found" });
      }

      return reply.send(period);
    },
  );

  // POST /v1/billing/periods/:year/:month/close
  fastify.post<{ Params: { year: string; month: string } }>(
    "/v1/billing/periods/:year/:month/close",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Close a billing period and generate claims from confirmed service records",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: {
            year: { type: "string", pattern: "^[0-9]{4}$" },
            month: { type: "string", pattern: "^(0?[1-9]|1[0-2])$" },
          },
          required: ["year", "month"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      try {
        const year = Number.parseInt(request.params.year, 10);
        const month = Number.parseInt(request.params.month, 10);

        if (year < 2000 || year > 2100) {
          return reply.status(400).send({ error: "Invalid year" });
        }
        if (month < 1 || month > 12) {
          return reply.status(400).send({ error: "Invalid month" });
        }

        const result = await billingPeriodsService.closePeriod(
          tenantId,
          year,
          month,
        );
        return reply.status(201).send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );
}
