import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { subscriptionService, ForbiddenError } from "../services/subscription.js";

const createPaymentIntentSchema = z.object({
  priceId: z.string().min(1),
});

const createPortalSessionSchema = z.object({
  returnUrl: z.string().url(),
});

export async function billingRoutes(fastify: FastifyInstance): Promise<void> {
  // POST /api/billing/payment-intent
  // Creates a Stripe subscription with incomplete status and returns the client_secret
  // for Stripe.js to confirm payment on the frontend.
  fastify.post(
    "/api/billing/payment-intent",
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ["Billing"],
        summary: "Create Stripe payment intent for subscription",
        body: {
          type: "object",
          required: ["priceId"],
          properties: {
            priceId: { type: "string" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              clientSecret: { type: "string" },
              subscriptionId: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const body = createPaymentIntentSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: "Invalid request", details: body.error.flatten() });
      }

      try {
        const result = await subscriptionService.createPaymentIntent(tenantId, body.data.priceId);
        return reply.send(result);
      } catch (err) {
        request.log.error({ err }, "Failed to create payment intent");
        return reply.status(500).send({ error: "Failed to create payment intent" });
      }
    }
  );

  // GET /api/billing/info
  // Returns current subscription status for the authenticated tenant.
  fastify.get(
    "/api/billing/info",
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ["Billing"],
        summary: "Get tenant billing info",
        response: {
          200: {
            type: "object",
            properties: {
              subscriptionStatus: { type: "string", nullable: true },
              trialEndsAt: { type: "string", nullable: true },
              currentPeriodEnd: { type: "string", nullable: true },
              gracePeriodEnd: { type: "string", nullable: true },
              hasActiveSubscription: { type: "boolean" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const info = await subscriptionService.getBillingInfo(tenantId);
        return reply.send(info);
      } catch (err) {
        request.log.error({ err }, "Failed to get billing info");
        return reply.status(500).send({ error: "Failed to get billing info" });
      }
    }
  );

  // POST /api/billing/portal
  // Creates a Stripe Customer Portal session and returns the redirect URL.
  // The frontend redirects the user to this URL to manage their subscription,
  // update payment methods, or view invoices within the Stripe-hosted portal.
  fastify.post(
    "/api/billing/portal",
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ["Billing"],
        summary: "Create Stripe Customer Portal session",
        body: {
          type: "object",
          required: ["returnUrl"],
          properties: {
            returnUrl: { type: "string", format: "uri" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              url: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const body = createPortalSessionSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: "Invalid request", details: body.error.flatten() });
      }

      try {
        const result = await subscriptionService.createPortalSession(tenantId, body.data.returnUrl);
        return reply.send(result);
      } catch (err) {
        request.log.error({ err }, "Failed to create portal session");
        return reply.status(500).send({ error: "Failed to create portal session" });
      }
    }
  );

  // GET /api/billing/invoices
  // Lists the last 24 invoices for the tenant's Stripe customer.
  fastify.get(
    "/api/billing/invoices",
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ["Billing"],
        summary: "List tenant invoices",
        response: {
          200: {
            type: "object",
            properties: {
              invoices: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    number: { type: "string", nullable: true },
                    status: { type: "string", nullable: true },
                    amountDue: { type: "number" },
                    amountPaid: { type: "number" },
                    currency: { type: "string" },
                    periodStart: { type: "string" },
                    periodEnd: { type: "string" },
                    hostedInvoiceUrl: { type: "string", nullable: true },
                    invoicePdfUrl: { type: "string", nullable: true },
                    createdAt: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const invoices = await subscriptionService.listInvoices(tenantId);
        return reply.send({ invoices });
      } catch (err) {
        request.log.error({ err }, "Failed to list invoices");
        return reply.status(500).send({ error: "Failed to list invoices" });
      }
    }
  );

  // GET /api/billing/invoices/:invoiceId/pdf
  // Proxies the Stripe-hosted invoice PDF to the client without storing it locally.
  // Enforces tenant ownership — a tenant can only fetch their own invoices.
  fastify.get(
    "/api/billing/invoices/:invoiceId/pdf",
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ["Billing"],
        summary: "Proxy Stripe invoice PDF",
        params: {
          type: "object",
          required: ["invoiceId"],
          properties: {
            invoiceId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Params: { invoiceId: string } }>, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const pdfUrl = await subscriptionService.getInvoicePdfUrl(
          tenantId,
          request.params.invoiceId
        );
        // Redirect to the Stripe-hosted PDF URL — no local storage (DSGVO compliant).
        return reply.status(302).redirect(pdfUrl);
      } catch (err) {
        if (err instanceof ForbiddenError) {
          return reply.status(403).send({ error: err.message });
        }
        request.log.error({ err }, "Failed to get invoice PDF");
        return reply.status(500).send({ error: "Failed to get invoice PDF" });
      }
    }
  );
}
