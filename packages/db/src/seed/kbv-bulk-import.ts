#!/usr/bin/env tsx
/**
 * KBV Doctors Bulk Import
 *
 * Downloads and imports the KBV Arztsuche dataset into doctors_directory.
 * Supports CSV import (primary) and annual update mode.
 *
 * Usage:
 *   pnpm dlx tsx src/seed/kbv-bulk-import.ts import <path/to/kbv.csv>
 *   pnpm dlx tsx src/seed/kbv-bulk-import.ts update <path/to/kbv.csv>   # clears + re-imports
 *   pnpm dlx tsx src/seed/kbv-bulk-import.ts stats                        # show current counts
 *
 * CSV format (semicolon-delimited, UTF-8, header row required):
 *   lanr;bsnr;vorname;nachname;fachgebiet;praxis_name;strasse;plz;ort;telefon;bundesland
 */

import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { db } from "../client.js";
import { doctorsDirectory } from "../schema/index.js";
import { sql } from "drizzle-orm";

const BATCH_SIZE = 500;

interface KBVRow {
  lanr?: string;
  bsnr?: string;
  vorname?: string;
  nachname: string;
  fachgebiet?: string;
  praxisName?: string;
  street?: string;
  postalCode: string;
  city: string;
  phone?: string;
  bundesland?: string;
}

function parseRow(headers: string[], values: string[]): KBVRow | null {
  const row: Record<string, string> = {};
  headers.forEach((h, i) => {
    row[h.trim().toLowerCase()] = (values[i] ?? "").trim();
  });

  const nachname = row["nachname"] ?? row["name"] ?? "";
  const postalCode = row["plz"] ?? row["postal_code"] ?? row["postleitzahl"] ?? "";
  const city = row["ort"] ?? row["city"] ?? row["stadt"] ?? "";

  if (!nachname || !postalCode || !city) return null;

  return {
    lanr: row["lanr"] || undefined,
    bsnr: row["bsnr"] || undefined,
    vorname: row["vorname"] || undefined,
    nachname,
    fachgebiet: row["fachgebiet"] || row["fach"] || undefined,
    praxisName: row["praxis_name"] ?? row["praxisname"] ?? row["praxis"] ?? undefined,
    street: row["strasse"] ?? row["street"] ?? undefined,
    postalCode,
    city,
    phone: row["telefon"] ?? row["phone"] ?? undefined,
    bundesland: row["bundesland"] ?? row["land"] ?? undefined,
  };
}

async function importFromCSV(csvPath: string, delimiter = ";"): Promise<number> {
  const rl = createInterface({
    input: createReadStream(csvPath, { encoding: "utf-8" }),
    crlfDelay: Number.POSITIVE_INFINITY,
  });

  let headers: string[] = [];
  let batch: KBVRow[] = [];
  let total = 0;
  let skipped = 0;

  for await (const line of rl) {
    if (!line.trim()) continue;

    const values = line.split(delimiter);

    if (headers.length === 0) {
      headers = values.map((h) => h.trim().toLowerCase());
      continue;
    }

    const row = parseRow(headers, values);
    if (!row) {
      skipped++;
      continue;
    }

    batch.push(row);

    if (batch.length >= BATCH_SIZE) {
      await insertBatch(batch);
      total += batch.length;
      batch = [];
      if (total % 10000 === 0) {
        process.stdout.write(`  ${total.toLocaleString()} rows imported...\r`);
      }
    }
  }

  if (batch.length > 0) {
    await insertBatch(batch);
    total += batch.length;
  }

  if (skipped > 0) {
    console.log(`  Skipped ${skipped} rows (missing required fields)`);
  }

  return total;
}

async function insertBatch(rows: KBVRow[]): Promise<void> {
  await db
    .insert(doctorsDirectory)
    .values(
      rows.map((r) => ({
        lanr: r.lanr,
        bsnr: r.bsnr,
        vorname: r.vorname,
        nachname: r.nachname,
        fachgebiet: r.fachgebiet,
        praxisName: r.praxisName,
        street: r.street,
        postalCode: r.postalCode,
        city: r.city,
        phone: r.phone,
        bundesland: r.bundesland,
      }))
    )
    .onConflictDoUpdate({
      target: doctorsDirectory.lanr,
      set: {
        bsnr: sql`excluded.bsnr`,
        vorname: sql`excluded.vorname`,
        nachname: sql`excluded.nachname`,
        fachgebiet: sql`excluded.fachgebiet`,
        praxisName: sql`excluded.praxis_name`,
        street: sql`excluded.street`,
        postalCode: sql`excluded.postal_code`,
        city: sql`excluded.city`,
        phone: sql`excluded.phone`,
        bundesland: sql`excluded.bundesland`,
        updatedAt: sql`now()`,
      },
    });
}

async function printStats(): Promise<void> {
  const result = await db.execute(
    sql`SELECT COUNT(*) AS total, COUNT(search_vector) AS indexed FROM doctors_directory`
  );
  const row = (result as any[])[0];
  console.log("Doctors directory stats:");
  console.log(`  Total entries: ${row?.total ?? "unknown"}`);
  console.log(`  GIN-indexed:   ${row?.indexed ?? "unknown"}`);
}

async function main() {
  const [, , command, csvPath] = process.argv;

  if (command === "stats") {
    await printStats();
    process.exit(0);
  }

  if (command !== "import" && command !== "update") {
    console.error("Usage: kbv-bulk-import.ts <import|update|stats> [csv-path]");
    process.exit(1);
  }

  if (!csvPath) {
    console.error("Error: CSV path required for import/update");
    process.exit(1);
  }

  if (command === "update") {
    console.log("Clearing existing doctors_directory entries...");
    await db.execute(sql`TRUNCATE TABLE doctors_directory`);
  }

  console.log(`Importing KBV data from: ${csvPath}`);
  const start = Date.now();
  const count = await importFromCSV(csvPath);
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);

  console.log(`\nImport complete: ${count.toLocaleString()} doctors in ${elapsed}s`);
  console.log("Run the migration (0106) to rebuild the GIN index after a bulk import.");

  process.exit(0);
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
