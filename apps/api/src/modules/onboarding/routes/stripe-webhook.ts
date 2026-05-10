import type { FastifyRequest, FastifyReply } from "fastify";
import Stripe from "stripe";
import { db, stripeWebhookEvents, eq, sql } from "@aivio/db";

function getStripe(): Stripe {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("STRIPE_SECRET_KEY is required");
  return new Stripe(key, { apiVersion: "2025-02-24.acacia" });
}

// Registers the Stripe webhook endpoint in its own plugin context so the
// content-type parser can receive the raw body needed for signature validation.
export async function registerStripeWebhookRoute(fastify: any) {
  await fastify.register(async (instance: any) => {
    // Override JSON parser to keep raw Buffer — required for Stripe sig validation
    instance.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (_req: FastifyRequest, body: Buffer, done: (err: null, result: Buffer) => void) => {
        done(null, body);
      }
    );

    instance.post(
      "/api/webhooks/onboarding/stripe",
      {
        config: { rateLimit: { max: 300, timeWindow: "1 minute" } },
        schema: {
          description:
            "Stripe webhook receiver. Handles setup_intent.succeeded / setup_intent.setup_failed.",
          tags: ["Webhooks"],
        },
      },
      async (request: FastifyRequest, reply: FastifyReply) => {
        const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"];
        if (!webhookSecret) {
          request.log.error("STRIPE_WEBHOOK_SECRET not configured");
          return reply.code(500).send({ error: "Webhook not configured" });
        }

        const sig = request.headers["stripe-signature"];
        if (!sig) {
          return reply.code(400).send({ error: "Missing stripe-signature header" });
        }

        const stripe = getStripe();
        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(
            request.body as Buffer,
            sig as string,
            webhookSecret
          ) as unknown as Stripe.Event;
        } catch (err) {
          request.log.warn({ err }, "Stripe webhook signature verification failed");
          return reply.code(400).send({ error: "Invalid signature" });
        }

        // Idempotency — ignore already-processed events
        const existing = await db
          .select({ id: stripeWebhookEvents.id })
          .from(stripeWebhookEvents)
          .where(eq(stripeWebhookEvents.id, event.id))
          .limit(1);

        if (existing.length > 0) {
          return reply.code(200).send({ received: true, duplicate: true });
        }

        // Insert log row immediately (before processing) so concurrent retries are deduped
        await db.insert(stripeWebhookEvents).values({
          id: event.id,
          type: event.type,
        });

        let processingError: string | null = null;

        try {
          if (event.type === "setup_intent.succeeded") {
            request.log.info(
              { eventId: event.id },
              "setup_intent.succeeded received — SEPA mandate flow pending schema migration"
            );
          } else if (event.type === "setup_intent.setup_failed") {
            request.log.warn(
              { eventId: event.id },
              "setup_intent.setup_failed received — SEPA mandate flow pending schema migration"
            );
          }
        } catch (err) {
          processingError = err instanceof Error ? err.message : String(err);
          request.log.error({ err, eventId: event.id }, "Stripe webhook processing error");
        }

        await db
          .update(stripeWebhookEvents)
          .set({
            processed: sql`true`,
            processedAt: sql`NOW()`,
            error: processingError === null ? sql`NULL` : sql`${processingError}`,
          })
          .where(eq(stripeWebhookEvents.id, event.id));

        // Always return 200 so Stripe stops retrying — errors are logged internally
        return reply.code(200).send({ received: true });
      }
    );
  });
}
