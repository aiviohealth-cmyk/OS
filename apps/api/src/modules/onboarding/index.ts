import type { FastifyInstance } from "fastify";
import { registerPlacesRoutes } from "./routes/places.js";
import { registerStage1Routes } from "./routes/stage1.js";
import { registerDemoRoutes } from "./routes/demo.js";
import { registerSepaRoutes } from "./routes/sepa.js";
import { registerStripeWebhookRoute } from "./routes/stripe-webhook.js";
import { registerStage2Routes } from "./routes/stage2.js";
import { startDemoTtlCron } from "./services/demo-ttl.service.js";

export async function registerOnboardingModule(fastify: FastifyInstance) {
  await registerPlacesRoutes(fastify);
  await registerStage1Routes(fastify);
  await registerDemoRoutes(fastify);
  await registerSepaRoutes(fastify);
  await registerStripeWebhookRoute(fastify);
  await registerStage2Routes(fastify);

  const timer = startDemoTtlCron(fastify.log);

  fastify.addHook("onClose", () => {
    clearInterval(timer);
  });
}
