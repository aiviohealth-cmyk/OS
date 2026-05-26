import type { FastifyInstance } from "fastify";

async function tasksModule(fastify: FastifyInstance) {
  // Tasks module - service only, no routes yet
  fastify.log.info("Tasks module loaded");
}

export default tasksModule;

export async function registerTasksModule(fastify: FastifyInstance) {
  await fastify.register(tasksModule);
}
