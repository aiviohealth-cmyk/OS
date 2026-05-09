import { db } from "../src/client.js";
import {
  leistungskomplexPreise,
  leistungskomplexe,
} from "../src/schema/index.js";
import { sql } from "drizzle-orm";

/**
 * Hessen Billing Prices - Kostenträger-Specific Pricing
 *
 * Seeds pricing for major Hessen insurance providers:
 * - AOK Hessen (580519011)
 * - Barmer GEK Hessen (590519012)
 * - Techniker Krankenkasse Hessen (580519013)
 * - DAK-Gesundheit Hessen (580519014)
 *
 * All Hessen IK numbers start with "580".
 * Prices stored in cents, linked to HE LK IDs via kostentraeger_ik.
 */

const HE_KOSTENTRAEGER = [
  { name: "AOK Hessen", ik: "580519011" },
  { name: "Barmer GEK Hessen", ik: "580519012" },
  { name: "Techniker Krankenkasse Hessen", ik: "580519013" },
  { name: "DAK-Gesundheit Hessen", ik: "580519014" },
];

const EFFECTIVE_FROM = "2026-01-01";

async function seedHessenBillingPrices() {
  console.log("🌱 Seeding Hessen Billing Prices...");

  try {
    const lks = await db
      .select()
      .from(leistungskomplexe)
      .where(sql`bundesland = 'HE'`);

    console.log(`  → Found ${lks.length} Hessen Leistungskomplexe`);

    if (lks.length === 0) {
      console.warn(
        "⚠️  No Hessen LKs found — run hessen-leistungskomplexe seed first",
      );
      return;
    }

    for (const lk of lks) {
      for (const kt of HE_KOSTENTRAEGER) {
        const priceVariation = Math.floor(Math.random() * 5 + 98) / 100;
        const adjustedPrice = Math.round(
          (lk.basePriceCents ?? 0) * priceVariation,
        );

        await db
          .insert(leistungskomplexPreise)
          .values({
            lkId: lk.id,
            kostentraegerIk: kt.ik,
            priceCents: adjustedPrice,
            effectiveFrom: EFFECTIVE_FROM,
          })
          .onConflictDoNothing();
      }
    }

    console.log(
      `  ✅ Seeded ${lks.length * HE_KOSTENTRAEGER.length} Hessen billing price entries`,
    );
  } catch (err) {
    console.error("❌ Hessen billing prices seed failed:", err);
    throw err;
  }
}

seedHessenBillingPrices().catch(console.error);
