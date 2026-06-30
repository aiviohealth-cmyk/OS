import type { FastifyInstance } from "fastify";
import { holdingsRoutes } from "./routes/holdings.js";

export async function registerHoldingsModule(fastify: FastifyInstance) {
  await fastify.register(async (instance) => {
    await holdingsRoutes(instance);
  });
}

export { holdingsService } from "./services/holdings.js";
