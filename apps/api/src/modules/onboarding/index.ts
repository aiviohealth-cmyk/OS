import type { FastifyInstance } from "fastify";

import { registerStage1Routes } from "./routes/stage1.js";
import { registerStage2Routes } from "./routes/stage2.js";
import { registerPlacesRoutes } from "./routes/places.js";
import { registerSepaRoutes } from "./routes/sepa.js";
import { registerStripeWebhookRoute } from "./routes/stripe-webhook.js";
import { registerDemoRoutes } from "./routes/demo.js";

export async function registerOnboardingModule(fastify: FastifyInstance) {
  await registerStage1Routes(fastify);
  await registerStage2Routes(fastify);
  await registerPlacesRoutes(fastify);
  await registerSepaRoutes(fastify);
  await registerStripeWebhookRoute(fastify);
  await registerDemoRoutes(fastify);
}
