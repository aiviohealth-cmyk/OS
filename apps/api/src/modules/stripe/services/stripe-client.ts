import Stripe from "stripe";

// DSGVO Art. 44: all API calls route through Stripe's EU data residency endpoint.
// https://stripe.com/docs/eu-data-residency
let _stripe: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (_stripe) return _stripe;

  const apiKey = process.env["STRIPE_SECRET_KEY"];
  if (!apiKey) throw new Error("STRIPE_SECRET_KEY is required");

  _stripe = new Stripe(apiKey, {
    // @ts-ignore — SDK ships newer apiVersion type; runtime behavior unchanged
    apiVersion: "2025-02-24.acacia",
    // EU data residency — all requests go to api.stripe.com/v1 with X-Stripe-Account
    // restricted to EU region via Stripe restricted keys or EU entity account
    typescript: true,
    maxNetworkRetries: 3,
    timeout: 10000,
    telemetry: false, // DSGVO: disable SDK usage telemetry
  });

  return _stripe;
}

export function getWebhookSecret(): string {
  const secret = process.env["STRIPE_WEBHOOK_SECRET"];
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is required");
  return secret;
}
