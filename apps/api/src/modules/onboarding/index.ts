import type { FastifyInstance } from "fastify";

export async function registerOnboardingModule(fastify: FastifyInstance) {
  await fastify.register(import("./routes/stage1.js"));
  await fastify.register(import("./routes/stage2.js"));
  await fastify.register(import("./routes/places.js"));
  await fastify.register(import("./routes/sepa.js"));
  await fastify.register(import("./routes/stripe-webhook.js"));
  await fastify.register(import("./routes/demo.js"));
}
