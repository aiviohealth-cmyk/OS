import type { FastifyInstance } from "fastify";
import { build } from "./app.js";

export const createTestServer = async (): Promise<FastifyInstance> => {
  const server = await build();
  await server.ready();
  return server;
};
