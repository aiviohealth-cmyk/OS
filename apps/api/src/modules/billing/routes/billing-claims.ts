// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { billingClaimsService } from "../services/billing-claims.js";

export async function billingClaimsRoutes(fastify: FastifyInstance) {
  // GET /v1/billing/claims
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/billing/claims",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List billing claims with filters",
        tags: ["Billing"],
        querystring: {
          type: "object",
          properties: {
            status: {
              type: "string",
              enum: [
                "draft",
                "validated",
                "submitted",
                "accepted",
                "rejected",
                "corrected",
              ],
            },
            billingPeriodId: { type: "string", format: "uuid" },
            patientId: { type: "string", format: "uuid" },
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

      const claims = await billingClaimsService.listClaims(tenantId, {
        status: request.query.status,
        billingPeriodId: request.query.billingPeriodId,
        patientId: request.query.patientId,
        limit: request.query.limit
          ? Number.parseInt(request.query.limit, 10)
          : 100,
        offset: request.query.offset
          ? Number.parseInt(request.query.offset, 10)
          : 0,
      });

      return reply.send(claims);
    },
  );

  // GET /v1/billing/claims/:id
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/claims/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get a specific billing claim with positions",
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

      const claim = await billingClaimsService.getClaim(
        tenantId,
        request.params.id,
      );
      if (!claim) {
        return reply.status(404).send({ error: "Claim not found" });
      }

      return reply.send(claim);
    },
  );

  // POST /v1/billing/claims/:id/validate
  fastify.post<{ Params: { id: string } }>(
    "/v1/billing/claims/:id/validate",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Validate claim and run plausibility checks",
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

      try {
        const result = await billingClaimsService.validateClaim(
          tenantId,
          request.params.id,
        );
        return reply.send(result);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Claim not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/billing/claims/:id/plausibility
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/claims/:id/plausibility",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get plausibility check results for a claim",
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

      try {
        const results = await billingClaimsService.getClaimPlausibility(
          tenantId,
          request.params.id,
        );
        return reply.send(results);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Claim not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // POST /v1/billing/claims/:id/plausibility/:resultId/resolve
  fastify.post<{
    Params: { id: string; resultId: string };
    Body: { overrideReason: string };
  }>(
    "/v1/billing/claims/:id/plausibility/:resultId/resolve",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Resolve a plausibility error with override reason",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            resultId: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          properties: {
            overrideReason: { type: "string", minLength: 1 },
          },
          required: ["overrideReason"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const userId = request.user?.id;
      if (!tenantId || !userId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      try {
        const { overrideReason } = request.body as { overrideReason: string };
        const result = await billingClaimsService.resolvePlausibilityError(
          tenantId,
          request.params.resultId,
          overrideReason,
          userId,
        );
        return reply.send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );
}
