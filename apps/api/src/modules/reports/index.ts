import type { FastifyInstance } from "fastify";
import { reportsRoutes } from "./routes/reports.js";

export async function registerReportsModule(fastify: FastifyInstance) {
  await fastify.register(async (instance) => {
    await reportsRoutes(instance);
  });
}

export { revenueReportService } from "./services/revenue-report.js";
