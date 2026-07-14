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
 *   - Generates ~8,250 search points via stride-12 across 01001–99999
 *     (replaces the old 99-prefix "XX000" approach — GRAAAAAA-12137)
 *   - Radius reduced to 20km to limit overlap while ensuring full coverage
 *   - Paginates each PLZ until moreResults=false
 *   - Upserts via LANR conflict key (doctors without LANR may appear multiple
 *     times across overlapping search radii — known limitation)
 *   - Rate limit: 200ms delay between requests (~5 req/s)
 *   - Estimated runtime for full crawl: ~8,250 × 200ms = 28min + pagination ≈ 3–6h
 *
 * Usage:
 *   pnpm db:crawl-kbv            # Full crawl (~8,250 PLZ codes)
 *   pnpm db:crawl-kbv -- --plz 10115  # Single PLZ test (5km radius)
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
const FULL_CRAWL_RADIUS_KM = 20;

// Generates ~8,250 search points by walking 01001–99999 in steps of 12.
// Stride-12 spacing at 20km radius gives >3× coverage overlap across Germany.
// Non-existent PLZ codes return empty API results and are skipped.
function generateGermanPlzList(): string[] {
  const codes: string[] = [];
  for (let i = 1001; i <= 99999; i += 12) {
    codes.push(i.toString().padStart(5, "0"));
  }
  return codes;
}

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
      return null;
    }

    const body = await resp.text();
    if (!body.startsWith("{")) {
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

async function crawlPlz(
  plz: string,
  opts: { dryRun: boolean; radiusKm: number; verbose?: boolean }
): Promise<{ count: number; pages: number }> {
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

    // Pagination diagnostic: log each page fetch so we can detect moreResults bugs
    if (opts.verbose) {
      process.stdout.write(` [page ${page + 1}]`);
    }

    page++;
    await sleep(RATE_LIMIT_MS);
  }

  if (batch.length > 0 && !opts.dryRun) {
    await upsertBatch(batch.splice(0));
  }

  return { count: total, pages: page + 1 };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const singlePlz = args.includes("--plz") ? args[args.indexOf("--plz") + 1] : null;
  const radiusKm = singlePlz ? 5 : FULL_CRAWL_RADIUS_KM;

  const targets = singlePlz ? [singlePlz] : generateGermanPlzList();

  console.log(`KBV API Crawler — ${dryRun ? "DRY RUN" : "LIVE"}`);
  console.log(`Targets: ${targets.length} PLZ codes | Radius: ${radiusKm}km`);
  if (!dryRun) console.log("Writing to doctors_directory...");
  console.log();

  let grandTotal = 0;
  let processed = 0;
  let paginatedCount = 0;
  const verbose = !!singlePlz;

  for (const plz of targets) {
    const { count, pages } = await crawlPlz(plz, { dryRun, radiusKm, verbose });
    grandTotal += count;
    processed++;
    if (pages > 1) paginatedCount++;

    if (processed % 10 === 0 || processed === targets.length || verbose) {
      process.stdout.write(
        `[${processed}/${targets.length}] PLZ ${plz}: ${count} (${pages}p) — Total: ${grandTotal.toLocaleString()}\n`
      );
    } else {
      process.stdout.write(
        `\r[${processed}/${targets.length}] PLZ ${plz}: ${count} — Total: ${grandTotal.toLocaleString()}`
      );
    }

    await sleep(RATE_LIMIT_MS);
  }

  console.log(`\nDone! Total fetched: ${grandTotal.toLocaleString()}`);
  console.log(`PLZ codes with pagination (>1 page): ${paginatedCount}`);
  if (dryRun) console.log("(Dry run — nothing was written to DB)");
}

main().catch((err) => {
  console.error("Crawler error:", err);
  process.exit(1);
});
