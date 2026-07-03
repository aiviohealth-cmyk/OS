import { db } from "../client.js";
import { doctorsDirectory } from "../schema/index.js";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

/**
 * KBV Doctors Directory Import Script
 *
 * Importiert KBV-Arztdaten aus CSV-Datei in doctors_directory Tabelle.
 *
 * Nutzung:
 *   pnpm tsx src/seed/kbv-doctors.import.ts import ./kbv-data.csv
 *
 * CSV-Format (Header erwartet):
 *   lanr,bsnr,vorname,nachname,fachgebiet,praxisName,street,postalCode,city,phone,bundesland
 */

interface KBVDoctorData {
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

export async function importKBVDoctors(csvPath?: string): Promise<number> {
  if (!csvPath) {
    console.log("No CSV path provided, skipping KBV import");
    return 0;
  }

  console.log(`Importing KBV doctors from ${csvPath}...`);

  const imported = await importFromCSV(csvPath);

  console.log(`Imported ${imported} doctors from KBV data`);
  return imported;
}

async function importFromCSV(filePath: string): Promise<number> {
  const rl = createInterface({
    input: createReadStream(filePath),
    crlfDelay: Number.POSITIVE_INFINITY,
  });

  const lines: string[] = [];
  for await (const line of rl) {
    lines.push(line);
  }

  if (lines.length < 2) {
    return 0;
  }

  const header = lines[0]!.split(",").map((h) => h.trim());
  const getData = (row: string[]) => {
    const obj: any = {};
    for (const [i, h] of header.entries()) {
      obj[h] = row[i]?.trim() || "";
    }
    return obj;
  };

  const batch: any[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i]!.split(",");
    if (row.length < 3) continue;

    const data = getData(row);
    if (!data.nachname) continue;
    batch.push({
      lanr: data.lanr ?? undefined,
      bsnr: data.bsnr ?? undefined,
      vorname: data.vorname ?? undefined,
      nachname: data.nachname,
      fachgebiet: data.fachgebiet ?? undefined,
      praxisName: data.praxisName ?? undefined,
      street: data.street ?? undefined,
      postalCode: data.postalCode ?? undefined,
      city: data.city ?? undefined,
      phone: data.phone ?? undefined,
      bundesland: data.bundesland ?? undefined,
      active: true,
    });

    if (batch.length >= 1000) {
      await db.insert(doctorsDirectory).values(batch).onConflictDoNothing();
      batch.length = 0;
    }
  }

  if (batch.length > 0) {
    await db.insert(doctorsDirectory).values(batch).onConflictDoNothing();
  }

  return lines.length - 1;
}

export async function updateKBVDoctors(csvPath?: string): Promise<number> {
  console.log("Updating KBV doctors directory...");

  const existing = await db.select({ id: doctorsDirectory.id }).from(doctorsDirectory).limit(1);

  if (existing.length === 0) {
    console.log("No existing doctors directory, running initial import");
    if (csvPath) {
      return await importFromCSV(csvPath);
    }
    return 0;
  }

  if (!csvPath) {
    console.log("No CSV path provided for update. Skipping.");
    return 0;
  }

  console.log("Updating from CSV...");
  const count = await importFromCSV(csvPath);
  console.log(`Updated ${count} doctors`);

  return count;
}

export async function clearKBVDoctors(): Promise<void> {
  console.log("Clearing KBV doctors directory...");
  await db.delete(doctorsDirectory);
  console.log("KBV doctors directory cleared");
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const command = args[0];
  const csvPath = args[1];

  (async () => {
    try {
      if (command === "import") {
        await importKBVDoctors(csvPath);
      } else if (command === "update") {
        await updateKBVDoctors(csvPath);
      } else if (command === "clear") {
        await clearKBVDoctors();
      } else {
        console.log("Usage: tsx kbv-doctors.import.ts <import|update|clear> [csvPath]");
        console.log("");
        console.log("Commands:");
        console.log("  import <csvPath>  Import doctors from CSV file");
        console.log("  update [csvPath]  Update existing doctors data");
        console.log("  clear             Clear all doctors data");
        console.log("");
        console.log("Examples:");
        console.log("  # Initial import");
        console.log("  pnpm tsx src/seed/kbv-doctors.import.ts import ./kbv-data.csv");
        console.log("");
        console.log("  # Annual update");
        console.log("  pnpm tsx src/seed/kbv-doctors.import.ts update ./kbv-data-2026.csv");
        console.log("");
        console.log("  # Clear all data");
        console.log("  pnpm tsx src/seed/kbv-doctors.import.ts clear");
        process.exit(1);
      }

      process.exit(0);
    } catch (error) {
      console.error("Error:", error);
      process.exit(1);
    }
  })();
}
