import type { FastifyInstance } from "fastify";
import gkvRoutes from "./routes.js";

export async function registerGkvModule(fastify: FastifyInstance) {
  await gkvRoutes(fastify);
}
