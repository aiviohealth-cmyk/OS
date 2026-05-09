import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import {
  getStripeClient,
  getWebhookSecret,
} from "../services/stripe-client.js";
import { handleStripeEvent } from "../services/webhook-handler.js";

export async function registerWebhookRoute(
  fastify: FastifyInstance,
): Promise<void> {
  // POST /api/webhooks/stripe
  // Receives raw body (pre-stored by the content-type parser in the parent scope)
  // and verifies Stripe signature. Rate limited to 60 req/min.
  fastify.post(
    "/api/webhooks/stripe",
    {
      config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
      schema: {
        tags: ["Webhooks"],
        summary: "Stripe webhook receiver",
        response: {
          200: {
            type: "object",
            properties: { received: { type: "boolean" } },
          },
        },
      },
    },
    async (
      request: FastifyRequest & { rawBody?: Buffer },
      reply: FastifyReply,
    ) => {
      const sig = request.headers["stripe-signature"];
      if (!sig || typeof sig !== "string") {
        return reply
          .status(400)
          .send({ error: "Missing stripe-signature header" });
      }

      const rawBody = (request as any).rawBody as Buffer | undefined;
      if (!rawBody) {
        return reply.status(400).send({ error: "Missing raw body" });
      }

      let event: import("stripe").Stripe.Event;
      try {
        event = getStripeClient().webhooks.constructEvent(
          rawBody,
          sig,
          getWebhookSecret(),
        );
      } catch (err) {
        request.log.warn(
          { err },
          "Stripe webhook signature verification failed",
        );
        return reply
          .status(400)
          .send({ error: "Webhook signature verification failed" });
      }

      try {
        await handleStripeEvent(event);
      } catch (err) {
        // Errors are persisted to stripe_webhook_events; return 200 to stop Stripe retries.
        request.log.error(
          { err, eventId: event.id, eventType: event.type },
          "Webhook processing error",
        );
      }

      return reply.send({ received: true });
    },
  );
}
