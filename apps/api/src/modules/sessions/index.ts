import type { FastifyInstance } from "fastify";
import { registerSessionRoutes } from "./routes/index.js";

export async function registerSessionsModule(fastify: FastifyInstance) {
  await fastify.register(async (instance) => {
    await registerSessionRoutes(instance);
  });
}

export { SessionService } from "./services/session.service.js";
