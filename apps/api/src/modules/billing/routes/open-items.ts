// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { openItemsService } from "../services/open-items.js";

export async function openItemsRoutes(fastify: FastifyInstance) {
  // GET /v1/billing/open-items
  fastify.get(
    "/v1/billing/open-items",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Get open receivables grouped by aging buckets (1-30, 31-60, 61-90, >90 days)",
        tags: ["Billing", "Open Items"],
        response: {
          200: {
            type: "object",
            properties: {
              totalOpenCents: { type: "number" },
              totalReceivedThisMonthCents: { type: "number" },
              buckets: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    label: { type: "string" },
                    count: { type: "number" },
                    totalOpenCents: { type: "number" },
                  },
                },
              },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    invoiceId: { type: "string" },
                    invoiceNumber: { type: "string" },
                    totalCents: { type: "number" },
                    paidCents: { type: "number" },
                    openCents: { type: "number" },
                    invoiceDate: { type: "string" },
                    dueDate: { type: "string" },
                    daysOverdue: { type: "number" },
                    status: { type: "string" },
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
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const summary = await openItemsService.getOpenItems(tenantId);
      return reply.send(summary);
    },
  );
}
