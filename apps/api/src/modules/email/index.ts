import type { FastifyInstance } from "fastify";
import { registerEmailRoutes } from "./routes/email.routes.js";

export async function registerEmailModule(fastify: FastifyInstance) {
  await fastify.register(async (instance) => {
    await registerEmailRoutes(instance);
  });
}

export { EmailSequenceService } from "./services/email-sequence.service.js";
