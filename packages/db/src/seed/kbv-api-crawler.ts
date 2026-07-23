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
 *   - Uses 10,813 official German PLZ codes from Geonames DE.txt (CC Attribution)
 *     (replaces stride-12 generator — GRAAAAAA-12148)
 *   - Radius 8km: each doctor has exactly one Praxis-PLZ, 8km guarantees the hit
 *   - Paginates each PLZ until moreResults=false
 *   - Upserts via LANR conflict key (doctors without LANR may appear multiple
 *     times across overlapping search radii — known limitation)
 *   - Rate limit: 1.5s delay between requests (~0.67 req/s) to avoid 116117.de WAF blocks
 *   - Retries: 3 attempts with 10s backoff on HTTP 500 (GRAAAAAA-12135)
 *   - Estimated runtime for full crawl: ~10,813 × 1.5s = ~4.5h (fits in GH Actions 6h cap)
 *
 * Usage:
 *   pnpm db:crawl-kbv            # Full crawl (~10,813 PLZ codes)
 *   pnpm db:crawl-kbv -- --plz 10115  # Single PLZ test (5km radius)
 *   pnpm db:crawl-kbv -- --dry-run    # Count without writing
 */

import { db } from "../client.js";
import { doctorsDirectory } from "../schema/index.js";
import { sql } from "drizzle-orm";
import { GERMAN_PLZ_LIST } from "./plz-list.js";
import { ProxyAgent, setGlobalDispatcher } from "undici";

// Optional Decodo/Smartproxy residential proxy support (GRAAAAAA-12135).
// Set HTTPS_PROXY env var to a proxy URL (e.g. http://user:pass@gate.decodo.com:10001).
// Uses undici ProxyAgent so native fetch() routes through the proxy.
const PROXY_URL = process.env.HTTPS_PROXY || process.env.https_proxy;
if (PROXY_URL) {
  try {
    const { ProxyAgent, setGlobalDispatcher } = await import("undici");
    setGlobalDispatcher(new ProxyAgent(PROXY_URL));
    console.log(`[proxy] Routing via ${PROXY_URL.replace(/:[^:@]+@/, ":***@")}`);
  } catch (e: unknown) {
    console.warn("[proxy] undici ProxyAgent not available:", (e as Error).message);
  }
}

const API_URL = "https://arztsuche.116117.de/api/data";
const AUTH = "Basic YmRwczpma3I0OTNtdmdfZg==";
const PAGE_SIZE = 120;
const RATE_LIMIT_MS = 1_500; // 1.5s between PLZ codes → ~0.67 req/s, avoids 116117.de WAF; fits in 6h GH Actions cap
const RETRY_DELAY_MS = 10_000; // 10s backoff on HTTP 500 before retry
const MAX_RETRIES = 3;
const BATCH_SIZE = 500;
const FULL_CRAWL_RADIUS_KM = 8;

// Residential proxy bypasses 116117.de F5 ASM WAF IP block (GRAAAAAA-12135).
// Set HTTPS_PROXY=http://user:pass@gate.smartproxy.com:10000 in GitHub Actions secrets.
if (process.env.HTTPS_PROXY) {
  setGlobalDispatcher(new ProxyAgent(process.env.HTTPS_PROXY));
  console.log("[proxy] Routing via residential proxy (Smartproxy)");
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

async function fetchDoctors(
  plz: string,
  page: number,
  radiusKm = 50,
  attempt = 0
): Promise<ApiResponse | null> {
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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const resp = await fetch(API_URL, {
      method: "POST",
      signal: controller.signal,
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
      clearTimeout(timer);
      if (attempt < MAX_RETRIES) {
        process.stderr.write(
          `  [retry ${attempt + 1}/${MAX_RETRIES}] PLZ ${plz} p${page}: HTTP ${resp.status} — waiting ${RETRY_DELAY_MS}ms\n`
        );
        await sleep(RETRY_DELAY_MS);
        return fetchDoctors(plz, page, radiusKm, attempt + 1);
      }
      process.stderr.write(
        `  [skip] PLZ ${plz} p${page}: HTTP ${resp.status} after ${MAX_RETRIES} retries\n`
      );
      return null;
    }

    const body = await resp.text();
    clearTimeout(timer);
    if (!body.startsWith("{")) {
      return null;
    }

    return JSON.parse(body) as ApiResponse;
  } catch (err) {
    clearTimeout(timer);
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
  // --plz-digit: filter via startsWith(prefix); accepts 1-digit (0–9) or 2-digit (00–99) for sub-shard mode
  const plzDigitIdx = args.indexOf("--plz-digit");
  const plzDigit = plzDigitIdx >= 0 ? args[plzDigitIdx + 1] : null;
  const radiusKm = singlePlz ? 5 : FULL_CRAWL_RADIUS_KM;

  const targets = singlePlz
    ? [singlePlz]
    : plzDigit
      ? GERMAN_PLZ_LIST.filter((plz) => plz.startsWith(plzDigit))
      : [...GERMAN_PLZ_LIST];

  console.log(`KBV API Crawler — ${dryRun ? "DRY RUN" : "LIVE"}`);
  console.log(
    `Targets: ${targets.length} PLZ codes | Radius: ${radiusKm}km${plzDigit ? ` | Digit filter: ${plzDigit}` : ""}`
  );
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
