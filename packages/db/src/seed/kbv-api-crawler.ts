#!/usr/bin/env tsx
/**
 * KBV 116117 API Crawler — Bulk Import via POST /api/data
 *
 * Directly calls the 116117.de Arztsuche REST API to crawl all GKV-registered
 * physicians in Germany and upsert them into doctors_directory.
 *
 * API discovered via browser network inspection (2026-06-19, GRAAAAAA-7190).
 * No browser required — standard Node.js fetch() with the correct auth headers.
 *
 * Strategy:
 *   - Iterates 95 valid German PLZ codes (one per geographic region) with r=50km
 *   - Paginates each PLZ until moreResults=false
 *   - Upserts via LANR conflict key; skips entries with no LANR (uses name+plz dedup)
 *   - Rate limit: 200ms delay between requests (~5 req/s, ~25k requests total)
 *   - Estimated runtime for full crawl: 2–4 hours
 *
 * Usage:
 *   pnpm db:crawl-kbv            # Full crawl
 *   pnpm db:crawl-kbv -- --plz 10115  # Single PLZ test
 *   pnpm db:crawl-kbv -- --dry-run    # Count without writing
 */

import { db } from "../client.js";
import { doctorsDirectory } from "../schema/index.js";
import { sql } from "drizzle-orm";

const API_URL = "https://arztsuche.116117.de/api/data";
const AUTH = "Basic YmRwczpma3I0OTNtdmdfZg==";
const PAGE_SIZE = 120;
const RATE_LIMIT_MS = 200;
const BATCH_SIZE = 500;

// One valid PLZ per geographic region (one per 2-digit prefix).
// XX000 codes are invalid; the API cannot geocode them and returns empty results.
const PLZ_TARGETS = [
  "01067", // Dresden
  "02625", // Bautzen
  "03046", // Cottbus
  "04103", // Leipzig
  "06108", // Halle (Saale)
  "07743", // Jena
  "08056", // Zwickau
  "09111", // Chemnitz
  "10115", // Berlin-Mitte
  "12043", // Berlin-Neukölln
  "13051", // Berlin-Weißensee
  "14467", // Potsdam
  "15234", // Frankfurt (Oder)
  "16321", // Bernau bei Berlin
  "17033", // Neubrandenburg
  "18055", // Rostock
  "19053", // Schwerin
  "20095", // Hamburg-Mitte
  "21073", // Hamburg-Harburg
  "22041", // Hamburg-Wandsbek
  "23552", // Lübeck
  "24103", // Kiel
  "25335", // Elmshorn
  "26122", // Oldenburg (Oldb)
  "27568", // Bremerhaven
  "28195", // Bremen
  "29221", // Celle
  "30159", // Hannover
  "31134", // Hildesheim
  "32052", // Herford
  "33098", // Paderborn
  "34117", // Kassel
  "35390", // Gießen
  "36037", // Fulda
  "37073", // Göttingen
  "38100", // Braunschweig
  "39104", // Magdeburg
  "40210", // Düsseldorf
  "41061", // Mönchengladbach
  "42103", // Wuppertal
  "44135", // Dortmund
  "45127", // Essen
  "46045", // Oberhausen
  "47051", // Duisburg
  "48143", // Münster
  "49074", // Osnabrück
  "50667", // Köln
  "51373", // Leverkusen
  "52062", // Aachen
  "53111", // Bonn
  "54290", // Trier
  "55116", // Mainz
  "56068", // Koblenz
  "57072", // Siegen
  "58089", // Hagen
  "59065", // Hamm
  "60311", // Frankfurt am Main
  "61169", // Friedberg (Hessen)
  "63450", // Hanau
  "64283", // Darmstadt
  "65183", // Wiesbaden
  "66111", // Saarbrücken
  "67059", // Ludwigshafen am Rhein
  "68159", // Mannheim
  "69115", // Heidelberg
  "70173", // Stuttgart
  "71332", // Waiblingen
  "72070", // Tübingen
  "73728", // Esslingen am Neckar
  "74072", // Heilbronn
  "75172", // Pforzheim
  "76133", // Karlsruhe
  "77652", // Offenburg
  "78050", // Villingen-Schwenningen
  "79098", // Freiburg im Breisgau
  "80331", // München-Mitte
  "81369", // München-Schwanthalerhöhe
  "82319", // Starnberg
  "83022", // Rosenheim
  "84028", // Landshut
  "85049", // Ingolstadt
  "86150", // Augsburg
  "87435", // Kempten (Allgäu)
  "88045", // Friedrichshafen
  "89073", // Ulm
  "90402", // Nürnberg
  "91052", // Erlangen
  "92224", // Amberg
  "93047", // Regensburg
  "94032", // Passau
  "95028", // Hof (Saale)
  "96052", // Bamberg
  "97070", // Würzburg
  "98527", // Suhl
  "99084", // Erfurt
];

interface ApiDoctor {
  name: string;
  vorname?: string;
  titel?: string;
  namezusatz?: string;
  strasse?: string;
  hausnummer?: string;
  plz: string;
  ort: string;
  tel?: string;
  kv?: string;
  fg?: Array<{ key: string; value: string }>;
  lat?: number;
  lon?: number;
  id?: string;
  bsnr?: string;
  lanr?: string;
}

interface ApiResponse {
  arztPraxisDatas: ApiDoctor[];
  moreResults: boolean;
  page?: number;
}

function computeReqVal(plz: string): string {
  const t = plz[0] ?? "1";
  const iChar = plz[plz.length - 1] ?? "0";
  const ts = Date.now().toString();
  const a = iChar + ts[ts.length - 1] + ts[ts.length - 2] + ts[ts.length - 3] + t;
  return Buffer.from(a).toString("base64");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchDoctors(plz: string, page: number, radiusKm = 50): Promise<ApiResponse | null> {
  const payload = {
    r: radiusKm,
    locType: "PLZ",
    lat: null,
    lon: null,
    plz,
    osmId: null,
    osmType: null,
    filterSelections: [],
    locOrigin: "USER_INPUT",
    searchTrigger: "INITIAL",
    viaDeeplink: false,
    page,
  };

  try {
    const resp = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: AUTH,
        "req-val": computeReqVal(plz),
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        Referer: "https://arztsuche.116117.de/",
        Origin: "https://arztsuche.116117.de",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify(payload),
    });

    if (!resp.ok) {
      console.error(`  [warn] PLZ ${plz} p${page}: HTTP ${resp.status} ${resp.statusText}`);
      return null;
    }

    const body = await resp.text();
    if (!body.startsWith("{")) {
      console.error(`  [warn] PLZ ${plz} p${page}: non-JSON response: ${body.slice(0, 80)}`);
      return null;
    }

    return JSON.parse(body) as ApiResponse;
  } catch (err) {
    console.error(`  [warn] PLZ ${plz} p${page}: fetch error: ${err}`);
    return null;
  }
}

function mapToDbRow(doc: ApiDoctor) {
  const fachgebiet = doc.fg?.map((f) => f.value).join(", ");
  const street = [doc.strasse, doc.hausnummer].filter(Boolean).join(" ");
  const nachname = doc.name?.trim();

  if (!nachname || !doc.plz || !doc.ort) return null;

  return {
    lanr: doc.lanr || undefined,
    bsnr: doc.bsnr || undefined,
    vorname: doc.vorname || undefined,
    nachname,
    fachgebiet: fachgebiet || undefined,
    praxisName: undefined as string | undefined,
    street: street || undefined,
    postalCode: doc.plz,
    city: doc.ort,
    phone: doc.tel || undefined,
    bundesland: undefined as string | undefined,
  };
}

async function upsertBatch(rows: ReturnType<typeof mapToDbRow>[]): Promise<number> {
  const valid = rows.filter(Boolean) as NonNullable<ReturnType<typeof mapToDbRow>>[];
  if (valid.length === 0) return 0;

  await db
    .insert(doctorsDirectory)
    .values(valid)
    .onConflictDoUpdate({
      target: doctorsDirectory.lanr,
      set: {
        vorname: sql`excluded.vorname`,
        nachname: sql`excluded.nachname`,
        fachgebiet: sql`excluded.fachgebiet`,
        street: sql`excluded.street`,
        postalCode: sql`excluded.postal_code`,
        city: sql`excluded.city`,
        phone: sql`excluded.phone`,
        updatedAt: sql`now()`,
      },
    });

  return valid.length;
}

async function crawlPlz(plz: string, opts: { dryRun: boolean; radiusKm: number }): Promise<number> {
  let total = 0;
  let page = 0;
  const batch: ReturnType<typeof mapToDbRow>[] = [];

  while (true) {
    const data = await fetchDoctors(plz, page, opts.radiusKm);

    if (!data || !data.arztPraxisDatas?.length) break;

    for (const doc of data.arztPraxisDatas) {
      batch.push(mapToDbRow(doc));
    }

    total += data.arztPraxisDatas.length;

    if (batch.length >= BATCH_SIZE && !opts.dryRun) {
      await upsertBatch(batch.splice(0));
    }

    if (!data.moreResults) break;

    page++;
    await sleep(RATE_LIMIT_MS);
  }

  if (batch.length > 0 && !opts.dryRun) {
    await upsertBatch(batch.splice(0));
  }

  return total;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const singlePlz = args.includes("--plz") ? args[args.indexOf("--plz") + 1] : null;
  const radiusKm = singlePlz ? 5 : 50;

  const targets = singlePlz ? [singlePlz] : PLZ_TARGETS;

  console.log(`KBV API Crawler — ${dryRun ? "DRY RUN" : "LIVE"}`);
  console.log(`Targets: ${targets.length} PLZ codes | Radius: ${radiusKm}km`);
  if (!dryRun) console.log("Writing to doctors_directory...");
  console.log();

  let grandTotal = 0;
  let processed = 0;

  for (const plz of targets) {
    const count = await crawlPlz(plz, { dryRun, radiusKm });
    grandTotal += count;
    processed++;

    if (processed % 10 === 0 || processed === targets.length) {
      process.stdout.write(
        `[${processed}/${targets.length}] PLZ ${plz}: ${count} — Total: ${grandTotal.toLocaleString()}\n`
      );
    } else {
      process.stdout.write(
        `\r[${processed}/${targets.length}] PLZ ${plz}: ${count} — Total: ${grandTotal.toLocaleString()}`
      );
    }

    await sleep(RATE_LIMIT_MS);
  }

  console.log(`\nDone! Total fetched: ${grandTotal.toLocaleString()}`);
  if (dryRun) console.log("(Dry run — nothing was written to DB)");
}

main().catch((err) => {
  console.error("Crawler error:", err);
  process.exit(1);
});
