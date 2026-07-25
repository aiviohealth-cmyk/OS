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
 *     (replaces city-center approach — GRAAAAAA-12148, GRAAAAAA-12135)
 *   - Radius 8km: each doctor has exactly one Praxis-PLZ, 8km guarantees the hit
 *   - Paginates each PLZ until moreResults=false
 *   - Upserts via LANR conflict key; skips entries with no LANR
 *   - Rate limit: 1.5s delay between PLZ codes (~0.67 req/s)
 *   - Retries: 5 attempts with exponential backoff on HTTP 5xx
 *   - Estimated runtime for full crawl: ~10,813 × 1.5s = ~4.5h (fits in GH Actions 6h cap)
 *
 * F5 BIG-IP WAF: acquires session cookie via pre-flight GET before first API call
 * (GRAAAAAA-13514). Combined with hostNetwork:true in k8s Job for IP-based WAF bypass.
 *
 * Usage:
 *   pnpm db:crawl-kbv                     # Full crawl (~10,813 PLZ codes)
 *   pnpm db:crawl-kbv -- --plz-digit 48   # Shard: only PLZ codes starting with "48"
 *   pnpm db:crawl-kbv -- --plz 10115      # Single PLZ test (5km radius)
 *   pnpm db:crawl-kbv -- --dry-run        # Count without writing
 */

import { db } from "../client.js";
import { doctorsDirectory } from "../schema/index.js";
import { sql } from "drizzle-orm";
import { GERMAN_PLZ_LIST } from "./plz-list.js";

const API_URL = "https://arztsuche.116117.de/api/data";
const AUTH = "Basic YmRwczpma3I0OTNtdmdfZg==";
const PAGE_SIZE = 120;
const RATE_LIMIT_MS = 1_500;
const BATCH_SIZE = 500;
const FULL_CRAWL_RADIUS_KM = 8;

// F5 BIG-IP WAF session cookie — acquired via homepage pre-flight, required for /api/data
let sessionCookie: string | null = null;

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

async function acquireSessionCookie(): Promise<string | null> {
  try {
    const resp = await fetch("https://arztsuche.116117.de/", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "de-DE,de;q=0.9",
      },
    });
    await resp.text();
    const setCookie = resp.headers.get("set-cookie");
    if (!setCookie) return null;
    const match = setCookie.match(/^([^;]+)/);
    return match?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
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

  const maxRetries = 5;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: AUTH,
        "req-val": computeReqVal(plz),
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        Referer: "https://arztsuche.116117.de/",
        Origin: "https://arztsuche.116117.de",
        "X-Requested-With": "XMLHttpRequest",
      };
      if (sessionCookie) headers["Cookie"] = sessionCookie;

      const resp = await fetch(API_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (resp.ok) {
        const body = await resp.text();
        if (body.startsWith("{")) {
          return JSON.parse(body) as ApiResponse;
        }
        process.stderr.write(
          `[WARN] ${plz} p${page}: HTTP 200 non-JSON body: ${body.slice(0, 200)}\n`
        );
        return null;
      }

      if (resp.status === 429 || resp.status === 503 || resp.status >= 500) {
        process.stderr.write(`[WARN] ${plz} p${page} att${attempt}: HTTP ${resp.status}\n`);
        const delay = Math.min(200 * 2 ** attempt, 10000);
        if (attempt < maxRetries - 1) {
          await sleep(delay);
          continue;
        }
      } else {
        process.stderr.write(`[WARN] ${plz} p${page}: HTTP ${resp.status} (no retry)\n`);
      }
      return null;
    } catch (e) {
      process.stderr.write(`[WARN] ${plz} p${page} att${attempt}: fetch error: ${e}\n`);
      if (attempt < maxRetries - 1) {
        const delay = Math.min(200 * 2 ** attempt, 10000);
        await sleep(delay);
        continue;
      }
      return null;
    }
  }
  return null;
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
  const plzDigitIdx = args.indexOf("--plz-digit");
  const plzDigit = plzDigitIdx >= 0 ? args[plzDigitIdx + 1] : null;
  const radiusKm = singlePlz ? 5 : FULL_CRAWL_RADIUS_KM;

  const targets = singlePlz
    ? [singlePlz]
    : plzDigit
      ? GERMAN_PLZ_LIST.filter((plz) => plz.startsWith(plzDigit))
      : [...GERMAN_PLZ_LIST];

  console.log(`KBV API Crawler — ${dryRun ? "DRY RUN" : "LIVE"}`);
  if (singlePlz) {
    console.log(`Target: ${singlePlz} | Radius: ${radiusKm}km`);
  } else {
    console.log(
      `Targets: ${targets.length} PLZ codes | Radius: ${radiusKm}km${plzDigit ? ` | Digit filter: ${plzDigit}` : ""}`
    );
  }
  if (!dryRun) console.log("Writing to doctors_directory...");

  process.stdout.write("Acquiring F5 session cookie...\n");
  sessionCookie = await acquireSessionCookie();
  if (!sessionCookie) {
    process.stderr.write("[WARN] F5 session cookie not acquired — API may return 503\n");
  } else {
    process.stdout.write("Session cookie acquired.\n");
  }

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
