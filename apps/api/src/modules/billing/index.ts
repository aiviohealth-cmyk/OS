import { db } from "@orai/db";
import { eq, tenants } from "@orai/db";
import type { FastifyInstance } from "fastify";
import { bankAccountsRoutes } from "./routes/bank-accounts.js";
import { billingClaimsRoutes } from "./routes/billing-claims.js";
import { billingPeriodsRoutes } from "./routes/billing-periods.js";
import { billingDashboardRoutes } from "./routes/dashboard.js";
import { dtaExportRoutes } from "./routes/dta-export.js";
import { elnwRoutes } from "./routes/elnw.js";
import { factoringRoutes } from "./routes/factoring.js";
import { groupInvoiceRoutes } from "./routes/group-invoices.js";
import { lnStatusRoutes } from "./routes/ln-status.js";
import { openItemsRoutes } from "./routes/open-items.js";
import { serviceRecordsRoutes } from "./routes/service-records.js";
import { elnwSubmissionsService } from "./services/elnw-submissions.js";

export async function registerBillingModule(fastify: FastifyInstance) {
  console.log("📋 Registering Billing Module (Abrechnungs-Modul)...");

  // Register billing routes
  await fastify.register(async (instance) => {
    await serviceRecordsRoutes(instance);
    await billingClaimsRoutes(instance);
    await billingPeriodsRoutes(instance);
    await billingDashboardRoutes(instance);
    await dtaExportRoutes(instance);
    await elnwRoutes(instance);
    await groupInvoiceRoutes(instance);
    await factoringRoutes(instance);
    await bankAccountsRoutes(instance);
    await openItemsRoutes(instance);
    await lnStatusRoutes(instance);
  });

  // Register hourly eLNW status polling cron
  scheduleElnwPollingJob();

  console.log("✅ Billing Module registered");
}

function scheduleElnwPollingJob(): void {
  function pollAllTenants(): void {
    db.select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.active, true))
      .then((rows) => {
        for (const row of rows) {
          elnwSubmissionsService.pollPendingSubmissions(row.id).catch((err) => {
            console.error(`[eLNW] Poll failed for tenant ${row.id}:`, err);
          });
        }
      })
      .catch((err) => console.error("[eLNW] Failed to fetch tenants for polling:", err));
  }

  // Run immediately after startup, then every hour
  setTimeout(pollAllTenants, 30_000);
  setInterval(pollAllTenants, 60 * 60 * 1000);
}

export { serviceRecordService } from "./services/service-records.js";
export { billingClaimsService } from "./services/billing-claims.js";
export { billingPeriodsService } from "./services/billing-periods.js";
export { dtaExportService } from "./services/dta-export.js";
export { elnwSubmissionsService } from "./services/elnw-submissions.js";
export { elnwGenerator } from "./services/elnw-generator.js";
export { EdifactEncoder, buildEdifactExport } from "./services/edifact-encoder.js";
export { elnwBundleBuilder } from "./services/elnw-bundle-builder.js";
export { elnwClearinghouse } from "./services/elnw-clearinghouse.js";
export type { IElnwClearinghouse } from "./services/elnw-clearinghouse.js";
export { groupInvoiceService } from "./services/group-invoice.js";
export { factoringService } from "./services/factoring.js";
export { openBankingService } from "./services/open-banking-service.js";
export { openItemsService } from "./services/open-items.js";
export { paymentMatcher } from "./services/payment-matcher.js";
export { dunningService } from "./services/dunning.js";
export { lnStatusService } from "./services/ln-status.js";
