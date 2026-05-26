import type { FastifyInstance } from "fastify";
import { estimatesRoutes } from "./routes/estimates.js";
import { pflegevertraegeRoutes } from "./routes/pflegevertraege.js";
import { leistungsnachweiseRoutes } from "./routes/leistungsnachweise.js";
import { signaturesRoutes } from "./routes/signatures.js";
import { leistungsplanungenRoutes } from "./routes/leistungsplanungen.js";
import { pflegebudgetsRoutes } from "./routes/pflegebudgets.js";
import { einsaetzeRoutes } from "./routes/einsaetze.js";

export async function registerKvModule(fastify: FastifyInstance) {
  console.log("📝 Registering KV & Pflegevertrag Module...");

  await fastify.register(async (instance) => {
    await estimatesRoutes(instance);
    await pflegevertraegeRoutes(instance);
    await leistungsnachweiseRoutes(instance);
    await signaturesRoutes(instance);
    await leistungsplanungenRoutes(instance);
    await pflegebudgetsRoutes(instance);
    await einsaetzeRoutes(instance);
  });

  console.log("✅ KV & Pflegevertrag Module registered");
}

export { EstimatesService } from "./services/estimates.js";
export { PflegevertragService } from "./services/pflegevertraege.js";
export { LeistungsnachweisService } from "./services/leistungsnachweise.js";
export { SignaturesService } from "./services/signatures.js";
export { PdfGeneratorService } from "./services/pdf-generator.js";
export { AnnexPdfService } from "./services/annex-pdf.js";
export { LeistungsplanungService } from "./services/leistungsplanung.js";
export { PflegebudgetService } from "./services/pflegebudget.js";
export type { TenantBranding, PatientInfo } from "./services/annex-pdf.js";
export type {
  BudgetType,
  BudgetPosition,
  PflegebudgetSummary,
} from "./services/pflegebudget.js";
