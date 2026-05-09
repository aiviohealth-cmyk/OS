import { db } from "../src/client.js";
import {
  leistungskomplexPreise,
  leistungskomplexe,
} from "../src/schema/index.js";
import { sql } from "drizzle-orm";

/**
 * NRW Billing Prices - Kostenträger-Specific Pricing
 *
 * Seeds pricing for major NRW insurance providers:
 * - AOK NRW (680217027)
 * - DAK-Gesundheit (103308016)
 * - Techniker Krankenkasse / TK NRW (110312017)
 * - BKK-Verbände (exemplarisch)
 *
 * Prices are stored in cents and linked to LK IDs via kostentraeger_ik
 */

const NRW_KOSTENTRAEGER = [
  { name: "AOK NRW", ik: "680217027" },
  { name: "DAK-Gesundheit", ik: "103308016" },
  { name: "Techniker Krankenkasse (TK)", ik: "110312017" },
  { name: "BKK Verbände", ik: "105308012" },
];

const EFFECTIVE_FROM = "2025-01-01";

async function seedBillingPrices() {
  console.log("🌱 Seeding NRW Billing Prices...");

  try {
    // Get all existing leistungskomplexe from NRW
    const lks = await db
      .select()
      .from(leistungskomplexe)
      .where(sql`bundesland = 'NRW'`);

    console.log(`  → Found ${lks.length} NRW Leistungskomplexe`);

    // For each LK, create pricing entries for each kostenträger
    // with slight variations to reflect actual contract differences
    for (const lk of lks) {
      for (const kt of NRW_KOSTENTRAEGER) {
        // Price variation: slight adjustments per kostenträger (±0-5%)
        // In production, these come from actual Vergütungsvereinbarungen
        const priceVariation = Math.floor(Math.random() * 5 + 98) / 100; // 98-103%
        const adjustedPrice = Math.round(
          (lk.basePriceCents ?? 0) * priceVariation,
        );

        await db
          .insert(leistungskomplexPreise)
          .values({
            lkId: lk.id,
            kostentraegerIk: kt.ik,
            preiseCents: adjustedPrice,
            effectiveFrom: EFFECTIVE_FROM,
            effectiveTo: null, // Currently valid
          })
          .onConflictDoNothing();
      }
    }

    console.log(
      `  → Created pricing for ${lks.length} LKs × ${NRW_KOSTENTRAEGER.length} kostenträger`,
    );
    console.log("✅ Billing prices seeded successfully");
  } catch (error) {
    console.error("❌ Error seeding billing prices:", error);
    throw error;
  }
}

export { seedBillingPrices };
