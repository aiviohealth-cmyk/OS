import type { FastifyInstance } from "fastify";
import { registerTasksRoutes } from "./routes.js";

async function tasksModule(fastify: FastifyInstance) {
  await registerTasksRoutes(fastify);
}

export default tasksModule;

export async function registerTasksModule(fastify: FastifyInstance) {
  await fastify.register(tasksModule);
}
