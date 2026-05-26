import type { FastifyInstance } from "fastify";
import careTransitionsRoutes from "./routes.js";
import { registerHkpAlertCron } from "./listeners.js";

async function careTransitionsModule(fastify: FastifyInstance) {
  await fastify.register(careTransitionsRoutes, { prefix: "/api/v1" });
  registerHkpAlertCron(fastify);
}

export default careTransitionsModule;

export async function registerCareTransitionsModule(fastify: FastifyInstance) {
  await fastify.register(careTransitionsModule);
}
