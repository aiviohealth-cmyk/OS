import type { FastifyInstance } from "fastify";
import { selfServiceRoutes } from "./routes.js";

export async function registerSelfServiceModule(fastify: FastifyInstance) {
  fastify.log.info("Registering Self-Service Module");
  await fastify.register(async (instance) => {
    await selfServiceRoutes(instance);
  });
  fastify.log.info("Self-Service Module registered");
}
