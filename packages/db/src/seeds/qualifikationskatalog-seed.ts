#!/usr/bin/env tsx
/**
 * Seed script for qualifications catalog
 * Runs migration 0084 and populates qualifications for all 16 German states
 * Based on §132a Abs. 4 SGB V framework agreements
 */

import { db } from "../client.js";
import { qualifications, bundeslandEnum, qualificationCategoryEnum } from "../schema/index.js";
import { qualificationsData } from "../../seeds/qualifikationskatalog.js";

async function seed() {
  console.log("Starting qualifications seed...");

  try {
    // Insert all qualifications
    for (const qual of qualificationsData) {
      await db
        .insert(qualifications)
        .values({
          bundesland: qual.bundesland as any,
          name: qual.name,
          description: qual.description,
          category: qual.category as any,
          recommendedVollkostensatzEurPerHour: qual.recommended_vollkostensatz_eur_per_hour,
          isSystem: true,
        })
        .onConflictDoNothing();
    }

    console.log(`✓ Successfully inserted ${qualificationsData.length} qualifications`);

    // Verify by counting
    const result = await db.select({ count: qualifications }).from(qualifications);
    console.log(`Total qualifications in database: ${result.length}`);

    // Show breakdown by state
    console.log("\nQualifications by Bundesland:");
    const byState = new Map<string, number>();
    for (const qual of qualificationsData) {
      byState.set(qual.bundesland, (byState.get(qual.bundesland) || 0) + 1);
    }
    for (const [state, count] of byState.entries()) {
      console.log(`  ${state}: ${count} qualifications`);
    }

    console.log("\n✓ Qualifications seed completed successfully!");
  } catch (error) {
    console.error("✗ Error during seeding:", error);
    process.exit(1);
  }
}

seed().catch(console.error);
