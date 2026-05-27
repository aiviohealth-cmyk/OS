import type { FastifyInstance } from "fastify";
import dementiaRoutes from "./routes.js";

export const registerDementiaModule = async (app: FastifyInstance): Promise<void> => {
  app.register(dementiaRoutes, { prefix: "/api/v1" });
};
