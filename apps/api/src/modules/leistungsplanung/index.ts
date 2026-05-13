import type { FastifyInstance } from "fastify";
import { registerCarePlansRoutes } from "./routes/care-plans.routes.js";
import { registerVerordnungenRoutes } from "./routes/verordnungen.routes.js";
import { registerPflegebudgetsRoutes } from "./routes/pflegebudgets.routes.js";
import { registerPatientBudgetsRoutes } from "./routes/patient-budgets.routes.js";
import { unverplanteLeistungenRoutes } from "./routes/unverplante-leistungen.routes.js";
import { einsatzAssignmentsRoutes } from "./routes/einsatz-assignments.routes.js";

export async function registerLeistungsplanungModule(fastify: FastifyInstance) {
  await registerCarePlansRoutes(fastify);
  await registerVerordnungenRoutes(fastify);
  await registerPflegebudgetsRoutes(fastify);
  await registerPatientBudgetsRoutes(fastify);
  await unverplanteLeistungenRoutes(fastify);
  await einsatzAssignmentsRoutes(fastify);
}

export { LeistungsplanungService } from "./services/LeistungsplanungService.js";
export { VerordnungQrParser } from "./services/VerordnungQrParser.js";
export { PflegebudgetService } from "./services/PflegebudgetService.js";
export { VerordnungenService } from "./services/VerordnungenService.js";
export { EstimateSyncService } from "./services/EstimateSyncService.js";
export * from "./schemas/care-plan.schema.js";
export * from "./schemas/verordnung.schema.js";
export * from "./schemas/pflegebudget.schema.js";
