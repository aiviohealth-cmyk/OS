import type { FastifyInstance } from "fastify";
import { serviceRecordsRoutes } from "./routes/service-records.js";
import { billingClaimsRoutes } from "./routes/billing-claims.js";
import { billingPeriodsRoutes } from "./routes/billing-periods.js";
import { dtaExportRoutes } from "./routes/dta-export.js";
<<<<<<< HEAD
import { lnStatusRoutes } from "./routes/ln-status.js";
=======
import { elnwRoutes } from "./routes/elnw.js";
import { groupInvoiceRoutes } from "./routes/group-invoices.js";
import { factoringRoutes } from "./routes/factoring.js";
import { bankAccountsRoutes } from "./routes/bank-accounts.js";
import { openItemsRoutes } from "./routes/open-items.js";
import { elnwSubmissionsService } from "./services/elnw-submissions.js";
import { db } from "@aivio/db";
import { tenants, eq } from "@aivio/db";
>>>>>>> develop

export async function registerBillingModule(fastify: FastifyInstance) {
  console.log("📋 Registering Billing Module (Abrechnungs-Modul)...");

  // Register billing routes
  await fastify.register(async (instance) => {
    await serviceRecordsRoutes(instance);
    await billingClaimsRoutes(instance);
    await billingPeriodsRoutes(instance);
    await dtaExportRoutes(instance);
<<<<<<< HEAD
    await lnStatusRoutes(instance);
  });

  console.log("✅ Billing Module registered");
}

=======
    await elnwRoutes(instance);
    await groupInvoiceRoutes(instance);
    await factoringRoutes(instance);
    await bankAccountsRoutes(instance);
    await openItemsRoutes(instance);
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

>>>>>>> develop
export { serviceRecordService } from "./services/service-records.js";
export { billingClaimsService } from "./services/billing-claims.js";
export { billingPeriodsService } from "./services/billing-periods.js";
export { dtaExportService } from "./services/dta-export.js";
<<<<<<< HEAD
export { lnStatusService } from "./services/ln-status.js";
=======
export { elnwSubmissionsService } from "./services/elnw-submissions.js";
export { elnwGenerator } from "./services/elnw-generator.js";
export { elnwClearinghouse } from "./services/elnw-clearinghouse.js";
export type { IElnwClearinghouse } from "./services/elnw-clearinghouse.js";
export { groupInvoiceService } from "./services/group-invoice.js";
export { factoringService } from "./services/factoring.js";
export { openBankingService } from "./services/open-banking-service.js";
export { openItemsService } from "./services/open-items.js";
export { paymentMatcher } from "./services/payment-matcher.js";
export { dunningService } from "./services/dunning.js";
>>>>>>> develop
