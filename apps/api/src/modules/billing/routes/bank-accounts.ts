// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { openBankingService } from "../services/open-banking-service.js";

export async function bankAccountsRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/bank-accounts/connect
  fastify.post(
    "/v1/billing/bank-accounts/connect",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Initiate Open Banking OAuth connection flow",
        tags: ["Billing", "Open Banking"],
        response: {
          200: {
            type: "object",
            properties: {
              url: { type: "string" },
              state: { type: "string" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const result = await openBankingService.initiateConnection(tenantId);
      return reply.send(result);
    },
  );

  // GET /v1/billing/bank-accounts/callback
  fastify.get<{ Querystring: { code: string; state: string } }>(
    "/v1/billing/bank-accounts/callback",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Handle OAuth callback after bank authorization",
        tags: ["Billing", "Open Banking"],
        querystring: {
          type: "object",
          required: ["code", "state"],
          properties: {
            code: { type: "string" },
            state: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { code, state } = request.query;
      const account = await openBankingService.handleCallback(
        tenantId,
        code,
        state,
      );
      return reply.status(201).send(account);
    },
  );

  // GET /v1/billing/bank-accounts
  fastify.get(
    "/v1/billing/bank-accounts",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List connected bank accounts for the tenant",
        tags: ["Billing", "Open Banking"],
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                iban: { type: "string" },
                bic: { type: "string" },
                accountName: { type: "string" },
                providerName: { type: "string" },
                status: { type: "string" },
                lastSyncAt: { type: "string", nullable: true },
                createdAt: { type: "string" },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const accounts = await openBankingService.listAccounts(tenantId);
      // Strip encrypted token from response
      return reply.send(
        accounts.map(({ accessTokenEncrypted: _, ...acc }) => acc),
      );
    },
  );

  // POST /v1/billing/bank-accounts/:id/sync
  fastify.post<{ Params: { id: string } }>(
    "/v1/billing/bank-accounts/:id/sync",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Manually trigger transaction sync for a bank account",
        tags: ["Billing", "Open Banking"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        response: {
          200: {
            type: "object",
            properties: {
              imported: { type: "number" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const imported = await openBankingService.syncTransactions(
          tenantId,
          request.params.id,
        );
        return reply.send({ imported });
      } catch (err: any) {
        if (err.message?.includes("not found")) {
          return reply.status(404).send({ error: err.message });
        }
        throw err;
      }
    },
  );

  // POST /v1/billing/bank-accounts/webhook
  fastify.post(
    "/v1/billing/bank-accounts/webhook",
    {
      schema: {
        description:
          "Receive real-time transaction webhook from Open Banking provider",
        tags: ["Billing", "Open Banking"],
      },
    },
    async (request, reply) => {
      // TODO GRAAAAAA-762: replace with provider-specific HMAC signature verification
      // e.g. FinAPI uses X-Finapi-Signature header
      const webhookSecret = process.env.OPEN_BANKING_WEBHOOK_SECRET;
      if (webhookSecret) {
        const provided = (request.headers as any)["x-webhook-secret"];
        if (provided !== webhookSecret) {
          return reply.status(401).send({ error: "Unauthorized" });
        }
      }
      await openBankingService.handleWebhook(request.body);
      return reply.status(204).send();
    },
  );
}
