import type { FastifyInstance } from "fastify";
import { blockConfigRoutes } from "./routes/block-config.routes.js";
import { registerCarePlansRoutes } from "./routes/care-plans.routes.js";
import { einsatzAssignmentsRoutes } from "./routes/einsatz-assignments.routes.js";
import { kostentraegerEigenanteilRoutes } from "./routes/kostentraeger-eigenanteil.routes.js";
import { registerKlientenLpRoutes } from "./routes/klienten-lp.routes.js";
import { lpVersionenRoutes } from "./routes/lp-versionen.routes.js";
import { registerPflegebudgetsRoutes } from "./routes/pflegebudgets.routes.js";
import { unverplanteLeistungenRoutes } from "./routes/unverplante-leistungen.routes.js";
import { registerVerordnungenRoutes } from "./routes/verordnungen.routes.js";

export async function registerLeistungsplanungModule(fastify: FastifyInstance) {
  await registerCarePlansRoutes(fastify);
  await registerVerordnungenRoutes(fastify);
  await registerPflegebudgetsRoutes(fastify);
  await unverplanteLeistungenRoutes(fastify);
  await einsatzAssignmentsRoutes(fastify);
  await blockConfigRoutes(fastify);
  await kostentraegerEigenanteilRoutes(fastify);
  await lpVersionenRoutes(fastify);
  await registerKlientenLpRoutes(fastify);
}

export { LeistungsplanungService } from "./services/LeistungsplanungService.js";
export { VerordnungQrParser } from "./services/VerordnungQrParser.js";
export { PflegebudgetService } from "./services/PflegebudgetService.js";
export { VerordnungenService } from "./services/VerordnungenService.js";
export { EstimateSyncService } from "./services/EstimateSyncService.js";
export { BlockConfigService } from "./services/BlockConfigService.js";
export { KostentraegerEigenanteilService } from "./services/KostentraegerEigenanteilService.js";
export { LpVersionService } from "./services/LpVersionService.js";
export * from "./schemas/care-plan.schema.js";
export * from "./schemas/verordnung.schema.js";
export * from "./schemas/pflegebudget.schema.js";
export * from "./schemas/leistungsplanung-version.schema.js";
export * from "./schemas/sign-flow.schema.js";
