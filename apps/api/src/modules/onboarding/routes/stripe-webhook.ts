import type { FastifyRequest, FastifyReply } from "fastify";
import Stripe from "stripe";
import {
  db,
  sepaMandates,
  stripeWebhookEvents,
  onboardingSessions,
  eq,
} from "@aivio/db";
import { provisionProductionTenant } from "../services/production-provision.service.js";

function getStripe(): Stripe {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("STRIPE_SECRET_KEY is required");
  return new Stripe(key, { apiVersion: "2026-04-22.dahlia" });
}

// Registers the Stripe webhook endpoint in its own plugin context so the
// content-type parser can receive the raw body needed for signature validation.
export async function registerStripeWebhookRoute(fastify: any) {
  await fastify.register(async (instance: any) => {
    // Override JSON parser to keep raw Buffer — required for Stripe sig validation
    instance.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (
        _req: FastifyRequest,
        body: Buffer,
        done: (err: null, result: Buffer) => void,
      ) => {
        done(null, body);
      },
    );

    instance.post(
      "/api/webhooks/stripe",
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
          return reply
            .code(400)
            .send({ error: "Missing stripe-signature header" });
        }

        const stripe = getStripe();
        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(
            request.body as Buffer,
            sig as string,
            webhookSecret,
          );
        } catch (err) {
          request.log.warn(
            { err },
            "Stripe webhook signature verification failed",
          );
          return reply.code(400).send({ error: "Invalid signature" });
        }

        // Idempotency — ignore already-processed events
        const existing = await db
          .select({ id: stripeWebhookEvents.id })
          .from(stripeWebhookEvents)
          .where(eq(stripeWebhookEvents.stripeEventId, event.id))
          .limit(1);

        if (existing.length > 0) {
          return reply.code(200).send({ received: true, duplicate: true });
        }

        // Insert log row immediately (before processing) so concurrent retries are deduped
        await db.insert(stripeWebhookEvents).values({
          stripeEventId: event.id,
          type: event.type,
          payload: event as any,
        } as any);

        let processingError: string | null = null;

        try {
          if (event.type === "setup_intent.succeeded") {
            await handleSetupIntentSucceeded(
              event.data.object as Stripe.SetupIntent,
              request.log,
            );
          } else if (event.type === "setup_intent.setup_failed") {
            await handleSetupIntentFailed(
              event.data.object as Stripe.SetupIntent,
              request.log,
            );
          }
          // Other event types are acknowledged but not processed
        } catch (err) {
          processingError = err instanceof Error ? err.message : String(err);
          request.log.error(
            { err, eventId: event.id },
            "Stripe webhook processing error",
          );
        }

        await db
          .update(stripeWebhookEvents)
          .set({
            processedAt: new Date(),
            processingError,
          } as any)
          .where(eq(stripeWebhookEvents.stripeEventId, event.id));

        // Always return 200 so Stripe stops retrying — errors are logged internally
        return reply.code(200).send({ received: true });
      },
    );
  });
}

async function handleSetupIntentSucceeded(
  setupIntent: Stripe.SetupIntent,
  log: FastifyRequest["log"],
): Promise<void> {
  const setupIntentId = setupIntent.id;
  const sessionId = setupIntent.metadata?.sessionId;

  if (!sessionId) {
    log.warn(
      { setupIntentId },
      "setup_intent.succeeded: no sessionId in metadata, skipping",
    );
    return;
  }

  // Check if mandate is already confirmed (confirm endpoint may have handled it)
  const mandateRows = await db
    .select()
    .from(sepaMandates)
    .where(eq(sepaMandates.stripeSetupIntentId, setupIntentId))
    .limit(1);

  const mandate = mandateRows[0];
  if (!mandate) {
    log.warn(
      { setupIntentId },
      "setup_intent.succeeded: no sepa_mandate record found, skipping",
    );
    return;
  }

  if (mandate.status !== "pending") {
    log.info(
      { setupIntentId, status: mandate.status },
      "setup_intent.succeeded: mandate already processed",
    );
    return;
  }

  // Mark mandate confirmed
  const pm = setupIntent.payment_method;
  const paymentMethodId = typeof pm === "string" ? pm : (pm?.id ?? null);
  const mandateId =
    typeof setupIntent.mandate === "string"
      ? setupIntent.mandate
      : ((setupIntent.mandate as Stripe.Mandate | null)?.id ?? null);

  await db
    .update(sepaMandates)
    .set({
      status: "confirmed",
      stripeMandateId: mandateId,
      stripePaymentMethodId: paymentMethodId,
      confirmedAt: new Date(),
      updatedAt: new Date(),
    } as any)
    .where(eq(sepaMandates.stripeSetupIntentId, setupIntentId));

  // Check if production provisioning is needed
  const sessions = await db
    .select()
    .from(onboardingSessions)
    .where(eq(onboardingSessions.id, sessionId))
    .limit(1);

  const session = sessions[0];
  if (!session) return;

  if (
    session.status === "sepa_pending" ||
    session.status === "demo_provisioned" ||
    session.status === "pending"
  ) {
    // Trigger provisioning — errors are caught and don't affect the webhook response
    try {
      await provisionProductionTenant(sessionId);
      log.info({ sessionId }, "Production tenant provisioned via webhook");
    } catch (err) {
      log.error(
        { err, sessionId },
        "Production provisioning via webhook failed",
      );
      throw err;
    }
  }
}

async function handleSetupIntentFailed(
  setupIntent: Stripe.SetupIntent,
  log: FastifyRequest["log"],
): Promise<void> {
  const setupIntentId = setupIntent.id;

  await db
    .update(sepaMandates)
    .set({
      status: "failed",
      failedAt: new Date(),
      updatedAt: new Date(),
    } as any)
    .where(eq(sepaMandates.stripeSetupIntentId, setupIntentId));

  const sessionId = setupIntent.metadata?.sessionId;
  if (sessionId) {
    // Reset session so the user can retry
    await db
      .update(onboardingSessions)
      .set({ status: "demo_provisioned", updatedAt: new Date() } as any)
      .where(eq(onboardingSessions.id, sessionId));
  }

  log.warn({ setupIntentId }, "SEPA setup_intent failed — user must retry");
}
