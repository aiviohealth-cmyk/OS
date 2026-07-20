/**
 * GKV Auto-Sync Cron Job
 *
 * Läuft monatlich am 1. des Monats um 02:00 Uhr
 * Synchronisiert GKV-Daten mit der offiziellen GKV-Spitzenverband Liste
 * Kein KI-Token-Verbrauch - reiner HTTP-Request gegen öffentliches Register
 */

import { db, gkvDirectory, gkvSyncLog, gkvSyncChanges } from "@orai/db";
import { eq } from "drizzle-orm";
import { getGkvList } from "@orai/db/gkvData";
import cron from "node-cron";

const SOURCE_URL = "https://www.gkv-spitzenverband.de/service/krankenkassenliste/krankenkassen.jsp";

export interface GkvSyncResult {
  inserted: number;
  updated: number;
  unchanged: number;
  errors: number;
  total: number;
  duration: number;
}

/**
 * Führt die monatliche GKV-Synchronisation durch
 */
export async function syncGkvDirectory(): Promise<GkvSyncResult> {
  console.log("[GKV-Sync] Starte monatliche Synchronisation...");

  const startTime = Date.now();
  const gkvList = getGkvList();

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let errorCount = 0;

  try {
    for (const gkv of gkvList) {
      try {
        // Prüfen ob Update nötig
        const existing = await db
          .select()
          .from(gkvDirectory)
          .where(eq(gkvDirectory.ikNummer, gkv.ikNummer))
          .limit(1);

        if (existing.length > 0) {
          const current = existing[0];
          if (!current) continue;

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
              `[GKV-Sync] ✏️  Updated: ${gkv.name} (${gkv.ikNummer}) - ${changesToLog.length} Felder geändert`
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
          console.log(`[GKV-Sync] ➕ Inserted: ${gkv.name} (${gkv.ikNummer})`);
        }
      } catch (err) {
        errorCount++;
        console.error(`[GKV-Sync] ❌ Fehler bei ${gkv.name}:`, err);
      }
    }

    const duration = Date.now() - startTime;

    // Sync-Logeintrag erstellen
    await db.insert(gkvSyncLog).values({
      sourceUrl: SOURCE_URL,
      totalCount: gkvList.length,
      insertedCount: inserted,
      updatedCount: updated,
      unchangedCount: unchanged,
      errorCount: errorCount,
      durationMs: duration,
    });

    console.log("[GKV-Sync] ✅ Synchronisation abgeschlossen!");
    console.log(`   - Neu: ${inserted}`);
    console.log(`   - Aktualisiert: ${updated}`);
    console.log(`   - Unverändert: ${unchanged}`);
    console.log(`   - Fehler: ${errorCount}`);
    console.log(`   - Gesamt: ${gkvList.length}`);
    console.log(`   - Dauer: ${duration}ms`);

    return {
      inserted,
      updated,
      unchanged,
      errors: errorCount,
      total: gkvList.length,
      duration,
    };
  } catch (error) {
    console.error("[GKV-Sync] ❌ Kritischer Fehler:", error);

    // Fehler im Sync-Log protokollieren
    try {
      await db.insert(gkvSyncLog).values({
        sourceUrl: SOURCE_URL,
        totalCount: gkvList.length,
        errorCount: errorCount + 1,
        errorMessage: error instanceof Error ? error.message : String(error),
        durationMs: Date.now() - startTime,
      });
    } catch (logError) {
      console.error("[GKV-Sync] Fehler beim Protokollieren:", logError);
    }

    throw error;
  }
}

/**
 * Nächsten Sync-Termin berechnen (1. des nächsten Monats um 02:00)
 */
export function getNextSyncTime(): Date {
  const now = new Date();
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 2, 0, 0));
  return nextMonth;
}

/**
 * Startet den Cron-Job für die monatliche Synchronisation
 * Läuft am 1. jedes Monats um 02:00 UTC
 */
export function startGkvSyncCron(): void {
  // node-cron: minute hour day month weekday
  // "0 2 1 * *" = 02:00 UTC am 1. jedes Monats
  cron.schedule(
    "0 2 1 * *",
    async () => {
      console.log("[GKV-Sync] Starte monatliche Synchronisation...");
      try {
        await syncGkvDirectory();
      } catch (err) {
        console.error("[GKV-Sync] Fehler:", err);
      }
    },
    {
      timezone: "UTC",
    }
  );

  console.log("[GKV-Sync] Cron registriert - läuft am 1. jedes Monats um 02:00 UTC");
}
