import Stripe from "stripe";
import { db, onboardingSessions, sepaMandates, eq } from "@aivio/db";

function getStripe(): Stripe {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("STRIPE_SECRET_KEY is required");
  return new Stripe(key, { apiVersion: "2026-04-22.dahlia" });
}

export interface SetupIntentResult {
  clientSecret: string;
  setupIntentId: string;
}

export async function createSepaSetupIntent(
  sessionId: string,
): Promise<SetupIntentResult> {
  const sessions = await db
    .select()
    .from(onboardingSessions)
    .where(eq(onboardingSessions.id, sessionId))
    .limit(1);

  const session = sessions[0];
  if (!session) throw new Error("Session not found");
  if (new Date() > session.expiresAt) throw new Error("Session expired");

  const validStatuses = ["pending", "demo_provisioned"];
  if (!validStatuses.includes(session.status)) {
    if (session.status === "sepa_pending")
      throw new Error("SEPA setup already initiated");
    if (session.status === "production_provisioned")
      throw new Error("Already provisioned");
    throw new Error(`Invalid session status: ${session.status}`);
  }

  const stripe = getStripe();

  // Create Stripe Customer so the mandate is linked to a billing identity
  const customer = await stripe.customers.create({
    email: session.email,
    name: session.name,
    metadata: { sessionId },
  });

  // SetupIntent for SEPA Direct Debit — requires mandate acceptance in the frontend
  const setupIntent = await stripe.setupIntents.create({
    customer: customer.id,
    payment_method_types: ["sepa_debit"],
    usage: "off_session",
    metadata: { sessionId },
  });

  if (!setupIntent.client_secret) {
    throw new Error("Stripe did not return a client_secret");
  }

  // Persist the mandate record
  await db.insert(sepaMandates).values({
    sessionId,
    stripeSetupIntentId: setupIntent.id,
    stripeCustomerId: customer.id,
    status: "pending",
  } as any);

  // Advance session status
  await db
    .update(onboardingSessions)
    .set({ status: "sepa_pending", updatedAt: new Date() } as any)
    .where(eq(onboardingSessions.id, sessionId));

  return {
    clientSecret: setupIntent.client_secret,
    setupIntentId: setupIntent.id,
  };
}

export interface MandateConfirmResult {
  setupIntentId: string;
  ibanLast4: string | null;
  accountHolderName: string | null;
}

// Called after Stripe Elements confirms the mandate client-side.
// Verifies the SetupIntent status with Stripe and marks our record confirmed.
// Production provisioning is triggered by the caller after this returns.
export async function confirmSepaMandate(
  setupIntentId: string,
): Promise<MandateConfirmResult> {
  const stripe = getStripe();
  const setupIntent = await stripe.setupIntents.retrieve(setupIntentId, {
    expand: ["payment_method", "mandate"],
  });

  if (setupIntent.status !== "succeeded") {
    throw new Error(`SetupIntent not succeeded: ${setupIntent.status}`);
  }

  const pm = setupIntent.payment_method as Stripe.PaymentMethod | null;
  const ibanLast4 = pm?.sepa_debit?.last4 ?? null;
  const accountHolderName = pm?.billing_details?.name ?? null;
  const mandateId =
    typeof setupIntent.mandate === "string"
      ? setupIntent.mandate
      : ((setupIntent.mandate as Stripe.Mandate | null)?.id ?? null);
  const paymentMethodId = pm?.id ?? null;

  await db
    .update(sepaMandates)
    .set({
      status: "confirmed",
      stripeMandateId: mandateId,
      stripePaymentMethodId: paymentMethodId,
      ibanLast4,
      accountHolderName,
      confirmedAt: new Date(),
      updatedAt: new Date(),
    } as any)
    .where(eq(sepaMandates.stripeSetupIntentId, setupIntentId));

  return { setupIntentId, ibanLast4, accountHolderName };
}

// Rollback: cancels the Stripe mandate + marks our record cancelled
export async function cancelSepaMandate(
  setupIntentId: string,
  reason: string,
): Promise<void> {
  const rows = await db
    .select()
    .from(sepaMandates)
    .where(eq(sepaMandates.stripeSetupIntentId, setupIntentId))
    .limit(1);

  const mandate = rows[0];
  if (!mandate || mandate.status === "cancelled") return;

  const stripe = getStripe();

  // Cancel the mandate in Stripe if confirmed
  if (mandate.stripeMandateId) {
    try {
      await stripe.mandates.retrieve(mandate.stripeMandateId);
      // Revoke by detaching the payment method — Stripe mandates cannot be directly cancelled
      if (mandate.stripePaymentMethodId) {
        await stripe.paymentMethods.detach(mandate.stripePaymentMethodId);
      }
    } catch {
      // Best-effort — log but don't throw
    }
  }

  await db
    .update(sepaMandates)
    .set({
      status: "cancelled",
      cancelledAt: new Date(),
      cancellationReason: reason,
      updatedAt: new Date(),
    } as any)
    .where(eq(sepaMandates.stripeSetupIntentId, setupIntentId));
}
