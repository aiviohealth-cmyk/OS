// @ts-nocheck
import type { FastifyInstance } from "fastify";
import {
  factoringService,
  FACTORING_DAYS_OPTIONS,
} from "../services/factoring.js";

export async function factoringRoutes(fastify: FastifyInstance) {
  // GET /v1/billing/factoring/terms
  fastify.get(
    "/v1/billing/factoring/terms",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Get available payment term types and factoring day options for this tenant, including the stored default pre-selection.",
        tags: ["Billing", "Factoring"],
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const terms = await factoringService.getFactoringTerms(tenantId);
      return reply.send(terms);
    },
  );

  // POST /v1/billing/factoring/assignments
  fastify.post<{
    Body: { invoiceId: string; paymentTermDays: number };
  }>(
    "/v1/billing/factoring/assignments",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Assign an invoice receivable to the factoring provider. Uses NullConnector when no provider API is configured (Phase 1).",
        tags: ["Billing", "Factoring"],
        body: {
          type: "object",
          required: ["invoiceId", "paymentTermDays"],
          properties: {
            invoiceId: { type: "string", format: "uuid" },
            paymentTermDays: {
              type: "integer",
              enum: [...FACTORING_DAYS_OPTIONS],
              description:
                "Factoring payment term in days: 2, 7, 14, 21, or 30",
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { invoiceId, paymentTermDays } = request.body;

      try {
        const assignment = await factoringService.createAssignment(
          tenantId,
          invoiceId,
          paymentTermDays as any,
        );
        return reply.status(201).send(assignment);
      } catch (error) {
        const msg = (error as Error).message;
        if (msg.includes("not found"))
          return reply.status(404).send({ error: msg });
        if (msg.includes("already has"))
          return reply.status(409).send({ error: msg });
        return reply.status(400).send({ error: msg });
      }
    },
  );

  // GET /v1/billing/factoring/assignments
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/billing/factoring/assignments",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "List all factoring assignments for this tenant, most recent first.",
        tags: ["Billing", "Factoring"],
        querystring: {
          type: "object",
          properties: {
            status: {
              type: "string",
              enum: ["assigned", "paid_out", "returned"],
              description: "Filter by assignment status",
            },
            limit: { type: "string", default: "100" },
            offset: { type: "string", default: "0" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const assignments = await factoringService.listAssignments(tenantId, {
        status: request.query.status,
        limit: request.query.limit
          ? Number.parseInt(request.query.limit, 10)
          : 100,
        offset: request.query.offset
          ? Number.parseInt(request.query.offset, 10)
          : 0,
      });

      return reply.send(assignments);
    },
  );
}
