import type { FastifyInstance } from "fastify";
import { elnwSubmissionsService } from "../services/elnw-submissions.js";

export async function elnwRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/periods/:id/submit-elnw
  fastify.post<{ Params: { id: string } }>(
    "/v1/billing/periods/:id/submit-elnw",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Submit eLNW for all validated claims in a billing period via nCara",
        tags: ["Billing", "eLNW"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
          required: ["id"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              submitted: { type: "number" },
              skipped: { type: "number" },
              errors: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const result = await elnwSubmissionsService.submitPeriod(
          tenantId,
          request.params.id,
        );
        return reply.send(result);
      } catch (err) {
        if ((err as Error).message.includes("not found")) {
          return reply.status(404).send({ error: (err as Error).message });
        }
        return reply.status(400).send({ error: (err as Error).message });
      }
    },
  );

  // GET /v1/billing/elnw-submissions
  fastify.get<{
    Querystring: {
      billingPeriodId?: string;
      status?: string;
      limit?: string;
      offset?: string;
    };
  }>(
    "/v1/billing/elnw-submissions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List eLNW submissions",
        tags: ["Billing", "eLNW"],
        querystring: {
          type: "object",
          properties: {
            billingPeriodId: { type: "string", format: "uuid" },
            status: {
              type: "string",
              enum: ["pending", "accepted", "rejected", "timeout"],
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

      const submissions = await elnwSubmissionsService.listSubmissions(
        tenantId,
        {
          billingPeriodId: request.query.billingPeriodId,
          status: request.query.status,
          limit: request.query.limit
            ? Number.parseInt(request.query.limit, 10)
            : 100,
          offset: request.query.offset
            ? Number.parseInt(request.query.offset, 10)
            : 0,
        },
      );

      return reply.send(submissions);
    },
  );

  // GET /v1/billing/elnw-submissions/:id
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/elnw-submissions/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Get eLNW submission details including XML payload and status",
        tags: ["Billing", "eLNW"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
          required: ["id"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const submission = await elnwSubmissionsService.getSubmission(
        tenantId,
        request.params.id,
      );

      if (!submission)
        return reply.status(404).send({ error: "Submission not found" });

      return reply.send(submission);
    },
  );
}
