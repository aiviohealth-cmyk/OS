#!/usr/bin/env node
/**
 * GKV Directory Vollimport Script
 *
 * Importiert alle ~90 aktiven GKV in die gkv_directory Tabelle
 * - IK-Nummer als Dedup-Key (Upsert via ik_nummer)
 * - Existierende Einträge werden aktualisiert
 * - Neue Einträge werden hinzugefügt
 * - Protokolliert Sync im gkv_sync_log
 *
 * Usage: cd packages/db && pnpm dlx tsx ../scripts/gkv-import.ts
 */

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { gkvDirectory, gkvSyncLog, gkvSyncChanges } from "../packages/db/src/schema/index.js";
import { getGkvList } from "../packages/db/src/gkvData.js";
import { eq, sql } from "drizzle-orm";

async function main() {
  console.log("🔄 Starte GKV Vollimport...");

  const connectionString =
    process.env.DATABASE_URL || "postgresql://aivio:aivio@localhost:5432/aivio_dev";

  const client = postgres(connectionString);
  const db = drizzle(client);

  const startTime = Date.now();
  const gkvList = getGkvList();
  console.log(`📋 Importiere ${gkvList.length} GKV-Einträge...`);

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let errorCount = 0;

  try {
    for (const gkv of gkvList) {
      try {
        // Prüfen ob Eintrag bereits existiert (via IK-Nummer)
        const existing = await db
          .select()
          .from(gkvDirectory)
          .where(eq(gkvDirectory.ikNummer, gkv.ikNummer))
          .limit(1);

        if (existing.length > 0) {
          // Eintrag existiert - prüfen ob Update nötig
          const current = existing[0];
          const needsUpdate =
            current.name !== gkv.name ||
            current.shortName !== gkv.shortName ||
            current.type !== gkv.type;

          if (needsUpdate) {
            // Feldänderungen protokollieren
            const changesToLog = [];
            if (current.name !== gkv.name) {
              changesToLog.push({ field: "name", old: current.name, new: gkv.name });
            }
            if (current.shortName !== gkv.shortName) {
              changesToLog.push({ field: "shortName", old: current.shortName, new: gkv.shortName });
            }
            if (current.type !== gkv.type) {
              changesToLog.push({ field: "type", old: current.type, new: gkv.type });
            }

            await db
              .update(gkvDirectory)
              .set({
                name: gkv.name,
                shortName: gkv.shortName || null,
                type: gkv.type,
                updatedAt: new Date(),
              })
              .where(eq(gkvDirectory.ikNummer, gkv.ikNummer));

            // Änderungen in gkv_sync_changes loggen
            for (const change of changesToLog) {
              await db.insert(gkvSyncChanges).values({
                gkvIkNummer: gkv.ikNummer,
                gkvName: gkv.name,
                fieldName: change.field,
                oldValue: change.old,
                newValue: change.new,
                syncTimestamp: new Date(),
              });
            }

            updated++;
            console.log(
              `✏️  Updated: ${gkv.name} (${gkv.ikNummer}) - ${changesToLog.length} Felder geändert`
            );
          } else {
            unchanged++;
          }
        } else {
          // Neuer Eintrag
          await db.insert(gkvDirectory).values({
            name: gkv.name,
            shortName: gkv.shortName || null,
            ikNummer: gkv.ikNummer,
            type: gkv.type,
            active: true,
          });
          inserted++;
          console.log(`➕ Inserted: ${gkv.name} (${gkv.ikNummer})`);
        }
      } catch (err) {
        errorCount++;
        console.error(`❌ Fehler bei ${gkv.name}:`, err);
      }
    }

    const duration = Date.now() - startTime;

    // Sync-Logeintrag erstellen
    await db.insert(gkvSyncLog).values({
      sourceUrl: "https://www.gkv-spitzenverband.de/service/krankenkassenliste/krankenkassen.jsp",
      totalCount: gkvList.length,
      insertedCount: inserted,
      updatedCount: updated,
      unchangedCount: unchanged,
      errorCount: errorCount,
      durationMs: duration,
    });

    console.log("\n✅ Import abgeschlossen!");
    console.log(`   - Neu: ${inserted}`);
    console.log(`   - Aktualisiert: ${updated}`);
    console.log(`   - Unverändert: ${unchanged}`);
    console.log(`   - Fehler: ${errorCount}`);
    console.log(`   - Gesamt: ${gkvList.length}`);
    console.log(`   - Dauer: ${duration}ms`);
  } catch (error) {
    console.error("❌ Fehler beim Import:", error);

    // Fehler im Sync-Log protokollieren
    try {
      await db.insert(gkvSyncLog).values({
        sourceUrl: "https://www.gkv-spitzenverband.de/service/krankenkassenliste/krankenkassen.jsp",
        totalCount: gkvList.length,
        errorCount: errorCount + 1,
        errorMessage: error instanceof Error ? error.message : String(error),
        durationMs: Date.now() - startTime,
      });
    } catch (logError) {
      console.error("❌ Fehler beim Protokollieren:", logError);
    }

    process.exit(1);
  } finally {
    await client.end();
  }
}

main().catch(console.error);
