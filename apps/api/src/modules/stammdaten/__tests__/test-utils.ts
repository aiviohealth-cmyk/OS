import type { FastifyInstance } from "fastify";
import { build } from "../../../app.js";
import { db, dementiaProfiles } from "@aivio/db";

export const createTestServer = async (): Promise<FastifyInstance> => {
  const server = await build();
  await server.ready();
  return server;
};

export const clearDatabase = async () => {
  await db.delete(dementiaProfiles);
};
