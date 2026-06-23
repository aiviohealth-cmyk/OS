import { db } from "../../client";
import { leistungskomplexe } from "../src/schema/leistungskomplexe.js";
import { demenzLeistungskatalog } from "../demenz-leistungskatalog.js";

const SONNENSCHEIN_TENANT_ID = "sonnenschein-demo-001";

async function seedDemenzLeistungskataloge() {
  console.log("🌱 Seeding Demenzpflege-Leistungskataloge (§45b SGB XI) bundesweit...");

  for (const lk of demenzLeistungskatalog) {
    await db
      .insert(leistungskomplexe)
      .values({
        bundesland: lk.bundesland,
        lkNumber: lk.lkNumber,
        name: lk.name,
        description: lk.description,
        sgbType: lk.sgbType,
        basePriceCents: lk.basePriceCents,
        timeMinutes: lk.timeMinutes,
        pricingModel: lk.pricingModel ?? "fixed",
        validFrom: new Date().toISOString().split("T")[0] as `${number}-${number}-${number}`,
      })
      .onConflictDoUpdate({
        target: [
          leistungskomplexe.bundesland,
          leistungskomplexe.lkNumber,
          leistungskomplexe.validFrom,
        ],
        set: {
          name: lk.name,
          description: lk.description,
          sgbType: lk.sgbType,
          basePriceCents: lk.basePriceCents,
          timeMinutes: lk.timeMinutes,
          pricingModel: lk.pricingModel ?? "fixed",
          updatedAt: new Date(),
        },
      });
  }

  console.log(`✅ ${demenzLeistungskatalog.length} Demenzpflege-Leistungskataloge seeded successfully!`);
}

export { seedDemenzLeistungskataloge };

// Auto-run when imported
seedDemenzLeistungskataloge().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
