import type { FastifyInstance } from "fastify";

export async function registerOnboardingModule(fastify: FastifyInstance) {
  await fastify.register(import("./routes/stage1"));
  await fastify.register(import("./routes/stage2"));
  await fastify.register(import("./routes/places"));
  await fastify.register(import("./routes/sepa"));
  await fastify.register(import("./routes/stripe-webhook"));
  await fastify.register(import("./routes/demo"));
}
