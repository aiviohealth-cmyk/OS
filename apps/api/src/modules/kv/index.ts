import type { FastifyInstance } from "fastify";
import { estimatesRoutes } from "./routes/estimates.js";
import { pflegevertraegeRoutes } from "./routes/pflegevertraege.js";
import { leistungsnachweiseRoutes } from "./routes/leistungsnachweise.js";
import { signaturesRoutes } from "./routes/signatures.js";
import { leistungsplaeneRoutes } from "./routes/leistungsplaene.js";
import { kostenvoranschlaegeRoutes } from "./routes/kostenvoranschlaege.js";
import { planEinsaetzeRoutes } from "./routes/plan-einsaetze.js";

export async function registerKvModule(fastify: FastifyInstance) {
  console.log("📝 Registering KV & Pflegevertrag Module...");

  await fastify.register(async (instance) => {
    await estimatesRoutes(instance);
    await pflegevertraegeRoutes(instance);
    await leistungsnachweiseRoutes(instance);
    await signaturesRoutes(instance);
    await leistungsplaeneRoutes(instance);
    await kostenvoranschlaegeRoutes(instance);
    await planEinsaetzeRoutes(instance);
  });

  console.log("✅ KV & Pflegevertrag Module registered");
}

export { EstimatesService } from "./services/estimates.js";
export { PflegevertragService } from "./services/pflegevertraege.js";
export { LeistungsnachweisService } from "./services/leistungsnachweise.js";
export { SignaturesService } from "./services/signatures.js";
export { PdfGeneratorService } from "./services/pdf-generator.js";
export { AnnexPdfService } from "./services/annex-pdf.js";
export { LeistungsplanService } from "./services/leistungsplaene.js";
export { BudgetEngine } from "./services/budget-engine.js";
export type { TenantBranding, PatientInfo } from "./services/annex-pdf.js";
