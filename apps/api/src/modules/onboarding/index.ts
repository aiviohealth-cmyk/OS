import type { FastifyInstance } from "fastify";
import { registerStripeWebhookRoute } from "./routes/stripe-webhook.js";

export async function registerOnboardingModule(fastify: FastifyInstance) {
  await registerStripeWebhookRoute(fastify);
}
