import type { FastifyInstance } from "fastify";
<<<<<<< HEAD
import { selfServiceRoutes } from "./routes.js";

export async function registerSelfServiceModule(fastify: FastifyInstance) {
  fastify.log.info("Registering Self-Service Module");
  await fastify.register(async (instance) => {
    await selfServiceRoutes(instance);
  });
  fastify.log.info("Self-Service Module registered");
=======

export async function registerSelfServiceModule(_fastify: FastifyInstance) {
  // TODO: Self-service module not yet implemented
>>>>>>> develop
}
