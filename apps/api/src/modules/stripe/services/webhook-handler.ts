import type Stripe from "stripe";
import { db, stripeWebhookEvents, tenants, eq } from "@aivio/db";
import { subscriptionService } from "./subscription.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyUpdate = Record<string, any>;

type HandledEventType =
  | "customer.subscription.created"
  | "customer.subscription.updated"
  | "customer.subscription.deleted"
  | "invoice.payment_succeeded"
  | "invoice.payment_failed";

const HANDLED_EVENTS = new Set<string>([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.payment_succeeded",
  "invoice.payment_failed",
]);

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  if (!HANDLED_EVENTS.has(event.type)) return;

  // Idempotency check — skip if already processed
  const [existing] = await db
    .select()
    .from(stripeWebhookEvents)
    .where(eq(stripeWebhookEvents.id, event.id))
    .limit(1);

  if (existing?.processed) return;

  // Insert or mark as in-flight
  await db
    .insert(stripeWebhookEvents)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .values({ id: event.id, type: event.type, processed: false } as any)
    .onConflictDoNothing();

  try {
    await dispatchEvent(event as Stripe.Event & { type: HandledEventType });

    await db
      .update(stripeWebhookEvents)
      .set({ processed: true, processedAt: new Date() } as AnyUpdate)
      .where(eq(stripeWebhookEvents.id, event.id));
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    await db
      .update(stripeWebhookEvents)
      .set({ error } as AnyUpdate)
      .where(eq(stripeWebhookEvents.id, event.id));
    throw err;
  }
}

async function dispatchEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const tenantId = sub.metadata?.["tenantId"];
      if (!tenantId) return;

      if (sub.status === "active") {
        const periodEnd = new Date((sub as any).current_period_end * 1000);
        await subscriptionService.activateSubscription(
          tenantId,
          sub.id,
          periodEnd,
        );
      } else if (sub.status === "past_due") {
        await subscriptionService.applyGracePeriod(tenantId);
      } else if (sub.status === "canceled" || sub.status === "unpaid") {
        await subscriptionService.cancelSubscription(tenantId);
      } else if (sub.status === "trialing") {
        const trialEnd = (sub as any).trial_end
          ? new Date((sub as any).trial_end * 1000)
          : null;
        await db
          .update(tenants)
          .set({
            subscriptionStatus: "trialing",
            trialEndsAt: trialEnd,
            updatedAt: new Date(),
          } as AnyUpdate)
          .where(eq(tenants.stripeSubscriptionId, sub.id));
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const tenantId = sub.metadata?.["tenantId"];
      if (!tenantId) return;
      await subscriptionService.cancelSubscription(tenantId);
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = (invoice as any).subscription as string | null;
      if (!subId) return;

      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.stripeSubscriptionId, subId))
        .limit(1);
      if (!tenant) return;

      const periodEnd = (invoice as any).period_end
        ? new Date((invoice as any).period_end * 1000)
        : null;
      await db
        .update(tenants)
        .set({
          subscriptionStatus: "active",
          gracePeriodEnd: null,
          currentPeriodEnd: periodEnd,
          updatedAt: new Date(),
        } as AnyUpdate)
        .where(eq(tenants.id, tenant.id));
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = (invoice as any).subscription as string | null;
      if (!subId) return;

      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.stripeSubscriptionId, subId))
        .limit(1);
      if (!tenant) return;

      await subscriptionService.applyGracePeriod(tenant.id);
      break;
    }
  }
}
