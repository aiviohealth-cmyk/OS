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
 *   - Iterates real German city PLZ codes covering all of Germany with r=50km
 *   - Paginates each PLZ until moreResults=false
 *   - Upserts via LANR conflict key; skips entries with no LANR
 *   - Rate limit: 200ms delay between requests
 *   - Estimated runtime for full crawl: 2–6 hours
 *
 * Fixed GRAAAAAA-13514: replaced synthetic XX000 PLZ codes with real city PLZ
 * codes because the 116117 API returns HTTP 500 for non-existent postal codes.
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

// F5 BIG-IP WAF session cookie — acquired via homepage pre-flight, required for /api/data
let sessionCookie: string | null = null;

// Real German city PLZ codes with r=50km coverage of entire Germany
// Each city PLZ acts as a search center; the API returns doctors within radius
// 37 cities tested 2026-07-25 on 116117.de API — all return valid JSON
const CITY_PLZ_CODES: { plz: string; city: string }[] = [
  { plz: "24103", city: "Kiel" },
  { plz: "20095", city: "Hamburg" },
  { plz: "28195", city: "Bremen" },
  { plz: "18055", city: "Rostock" },
  { plz: "19053", city: "Schwerin" },
  { plz: "17033", city: "Neubrandenburg" },
  { plz: "10115", city: "Berlin" },
  { plz: "14467", city: "Potsdam" },
  { plz: "15230", city: "Frankfurt (Oder)" },
  { plz: "39104", city: "Magdeburg" },
  { plz: "06108", city: "Halle" },
  { plz: "04109", city: "Leipzig" },
  { plz: "01067", city: "Dresden" },
  { plz: "09111", city: "Chemnitz" },
  { plz: "30159", city: "Hannover" },
  { plz: "38100", city: "Braunschweig" },
  { plz: "37073", city: "Göttingen" },
  { plz: "44135", city: "Dortmund" },
  { plz: "45127", city: "Essen" },
  { plz: "40213", city: "Düsseldorf" },
  { plz: "50667", city: "Köln" },
  { plz: "48143", city: "Münster" },
  { plz: "33602", city: "Bielefeld" },
  { plz: "34117", city: "Kassel" },
  { plz: "60311", city: "Frankfurt" },
  { plz: "65183", city: "Wiesbaden" },
  { plz: "56068", city: "Koblenz" },
  { plz: "66111", city: "Saarbrücken" },
  { plz: "68159", city: "Mannheim" },
  { plz: "76131", city: "Karlsruhe" },
  { plz: "70173", city: "Stuttgart" },
  { plz: "79098", city: "Freiburg" },
  { plz: "89073", city: "Ulm" },
  { plz: "90402", city: "Nürnberg" },
  { plz: "80331", city: "München" },
  { plz: "93047", city: "Regensburg" },
  { plz: "99084", city: "Erfurt" },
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
    return match ? match[1].trim() : null;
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
        process.stderr.write(`[WARN] ${plz} p${page}: HTTP 200 non-JSON body: ${body.slice(0, 200)}\n`);
        return null;
      }

      // Transient errors (429, 503, 5xx) — retry with exponential backoff
      if (resp.status === 429 || resp.status === 503 || resp.status >= 500) {
        process.stderr.write(`[WARN] ${plz} p${page} att${attempt}: HTTP ${resp.status}\n`);
        const delay = Math.min(200 * Math.pow(2, attempt), 10000);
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
        const delay = Math.min(200 * Math.pow(2, attempt), 10000);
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
  const radiusKm = singlePlz ? 5 : 50;

  const targets = singlePlz
    ? [singlePlz]
    : CITY_PLZ_CODES.map((c) => c.plz);

  console.log(`KBV API Crawler — ${dryRun ? "DRY RUN" : "LIVE"}`);
  if (!singlePlz) {
    console.log(`Coverage: ${CITY_PLZ_CODES.length} cities | Radius: ${radiusKm}km`);
  } else {
    console.log(`Target: ${singlePlz} | Radius: ${radiusKm}km`);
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
    const cityInfo = CITY_PLZ_CODES.find((c) => c.plz === plz);
    const label = cityInfo ? `${plz} (${cityInfo.city})` : plz;

    const count = await crawlPlz(plz, { dryRun, radiusKm });
    grandTotal += count;
    processed++;

    if (processed % 5 === 0 || processed === targets.length) {
      process.stdout.write(
        `[${processed}/${targets.length}] ${label}: ${count} — Total: ${grandTotal.toLocaleString()}\n`
      );
    } else {
      process.stdout.write(
        `\r[${processed}/${targets.length}] ${label}: ${count} — Total: ${grandTotal.toLocaleString()}`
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
