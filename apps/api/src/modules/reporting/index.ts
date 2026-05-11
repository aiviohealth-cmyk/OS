import annualTargetRoutes from "./routes/annual-target.routes.js";
import multiYearKpiRoutes from "./routes/multi-year-kpi.routes.js";
import { registerReportingModule as registerLegacyRoutes } from "./routes.js";

export async function registerReportingModule(fastify: any) {
  await registerLegacyRoutes(fastify);
  await fastify.register(annualTargetRoutes, { prefix: "/api/v1" });
  await fastify.register(multiYearKpiRoutes, { prefix: "/api/v1" });
}
