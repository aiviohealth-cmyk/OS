import type { FastifyInstance } from "fastify";
import { serviceRecordsRoutes } from "./routes/service-records.js";
import { billingClaimsRoutes } from "./routes/billing-claims.js";
import { billingPeriodsRoutes } from "./routes/billing-periods.js";
import { dtaExportRoutes } from "./routes/dta-export.js";
import { lnStatusRoutes } from "./routes/ln-status.js";

export async function registerBillingModule(fastify: FastifyInstance) {
  console.log("📋 Registering Billing Module (Abrechnungs-Modul)...");

  // Register billing routes
  await fastify.register(async (instance) => {
    await serviceRecordsRoutes(instance);
    await billingClaimsRoutes(instance);
    await billingPeriodsRoutes(instance);
    await dtaExportRoutes(instance);
    await lnStatusRoutes(instance);
  });

  console.log("✅ Billing Module registered");
}

export { serviceRecordService } from "./services/service-records.js";
export { billingClaimsService } from "./services/billing-claims.js";
export { billingPeriodsService } from "./services/billing-periods.js";
export { dtaExportService } from "./services/dta-export.js";
export { lnStatusService } from "./services/ln-status.js";
