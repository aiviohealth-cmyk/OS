#!/usr/bin/env node --experimental-strip-types
/**
 * Structural CI Guard: Qualifikationskatalog SSoT & Anti-Pattern Check
 *
 * Catches and permanently prevents the anti-patterns from:
 * - GRAAAAAA-14714 (FE hardcoding QUAL_PILL_CFG with pflegehilfskraft: null)
 * - GRAAAAAA-14819 (BE qualification-shortcode.ts hardcoding pflegehilfskraft: "PH",
 *   where "PH" is not in the catalog)
 * - GRAAAAAA-15204 / GRAAAAAA-15234 / GRAAAAAA-15258 (PH-LG1/LG2 color discrepancies)
 * - GRAAAAAA-15279 (Elimination of hardcoded enum anti-pattern structurally)
 *
 * Runs in CI (lint-and-typecheck) and pre-commit — no DB or network required.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  QUALIFIKATIONSKATALOG_NRW,
  VALID_CATALOG_CODES,
  LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE,
  SHORT_DISPLAY_CODES,
  CATALOG_PILL_COLORS,
} from "../packages/db/src/qualifikationskatalogData.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(__dirname, "..");

let FAILED = false;

function fail(msg, details = null) {
  FAILED = true;
  console.error(`\n❌ FAIL: ${msg}`);
  if (details) {
    console.error(`   ${details}`);
  }
}

console.log("=== Checking Qualifikationskatalog Single Source of Truth ===");

// ─── 1. Canonical SSoT Sanity Check ───────────────────────────────────────────
console.log("\n[1/5] Validating canonical Qualifikationskatalog data...");

if (!Array.isArray(QUALIFIKATIONSKATALOG_NRW) || QUALIFIKATIONSKATALOG_NRW.length < 10) {
  fail("QUALIFIKATIONSKATALOG_NRW must have at least 10 entries");
}

const seenCodes = new Set();
for (const entry of QUALIFIKATIONSKATALOG_NRW) {
  if (!entry.code || typeof entry.code !== "string") {
    fail(`Invalid code in entry: ${JSON.stringify(entry)}`);
  }
  if (seenCodes.has(entry.code)) {
    fail(`Duplicate code '${entry.code}' in QUALIFIKATIONSKATALOG_NRW`);
  }
  seenCodes.add(entry.code);

  if (!entry.langform || typeof entry.langform !== "string") {
    fail(`Entry '${entry.code}' is missing langform`);
  }
  if (!entry.sortOrder) {
    fail(`Entry '${entry.code}' is missing sortOrder`);
  }

  // If pill colors exist, validate format
  if (entry.pillTextColor && !/^#[0-9A-Fa-f]{6}$/.test(entry.pillTextColor)) {
    fail(
      `Entry '${entry.code}' has invalid pillTextColor '${entry.pillTextColor}' (must be #RRGGBB)`
    );
  }
  if (entry.pillBgColor && !/^#[0-9A-Fa-f]{6}$/.test(entry.pillBgColor)) {
    fail(`Entry '${entry.code}' has invalid pillBgColor '${entry.pillBgColor}' (must be #RRGGBB)`);
  }
  if (entry.pillBgTint && !entry.pillBgTint.startsWith("rgba(")) {
    fail(
      `Entry '${entry.code}' has invalid pillBgTint '${entry.pillBgTint}' (must start with rgba)`
    );
  }
}

// Ensure "PH" is NEVER present as a code (must be "PH LG1" or "PH LG2")
if (seenCodes.has("PH")) {
  fail(
    "CRITICAL: 'PH' detected in QUALIFIKATIONSKATALOG_NRW. The catalog must only use 'PH LG1' and 'PH LG2'."
  );
}
if (!seenCodes.has("PH LG1") || !seenCodes.has("PH LG2")) {
  fail("CRITICAL: 'PH LG1' and 'PH LG2' must both be present in QUALIFIKATIONSKATALOG_NRW.");
}

console.log(
  `✓ Canonical catalog has ${QUALIFIKATIONSKATALOG_NRW.length} valid entries without bare 'PH'.`
);

// ─── 2. Legacy Mapping Sanity Check ──────────────────────────────────────────
console.log("\n[2/5] Validating legacy primary qualification mapping...");

if (LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE["pflegehilfskraft"] === "PH") {
  fail(
    "CRITICAL: LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE maps 'pflegehilfskraft' to 'PH'. It must map to 'PH LG1'."
  );
}
if (LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE["pflegehilfskraft"] !== "PH LG1") {
  fail(
    `'pflegehilfskraft' must map to 'PH LG1', got '${LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE["pflegehilfskraft"]}'`
  );
}

for (const [legacyKey, targetCode] of Object.entries(LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE)) {
  if (!seenCodes.has(targetCode)) {
    fail(
      `Legacy key '${legacyKey}' maps to target code '${targetCode}' which does NOT exist in catalog!`
    );
  }
}

console.log(
  "✓ Legacy primary qualification mapping maps all keys to valid catalog codes (pflegehilfskraft -> PH LG1)."
);

// ─── 3. Generated Frontend File Synchronization Check ────────────────────────
console.log("\n[3/5] Validating generated frontend catalog synchronization...");

const GENERATED_FE_FILE = join(ROOT, "apps/web/src/lib/api/generated-qualifikationskatalog.ts");
let feContent = "";
try {
  feContent = readFileSync(GENERATED_FE_FILE, "utf8");
} catch {
  fail(
    `Missing generated file: ${GENERATED_FE_FILE}. Run: node --experimental-strip-types scripts/generate-qualifikationskatalog.mjs`
  );
}

if (feContent) {
  // Check that every catalog code appears in the generated file
  for (const code of VALID_CATALOG_CODES) {
    if (!feContent.includes(`"${code}"`)) {
      fail(
        `Generated FE file is missing catalog code: "${code}". Run: node --experimental-strip-types scripts/generate-qualifikationskatalog.mjs`
      );
    }
  }

  // Check that bare "PH" is not in CATALOG_QUALIFICATION_CODES
  if (feContent.includes('"PH",') || feContent.includes('"PH"\n')) {
    fail(`Generated FE file contains bare "PH" code in CATALOG_QUALIFICATION_CODES!`);
  }

  // Check that pflegehilfskraft maps to PH LG1
  if (feContent.includes('"pflegehilfskraft": "PH"')) {
    fail(`Generated FE file maps "pflegehilfskraft" to "PH"! Must be "PH LG1".`);
  }
}

console.log("✓ Generated frontend file is synchronized with SSoT.");

// ─── 4. Seed Synchronization Check ───────────────────────────────────────────
console.log("\n[4/5] Validating DB seed-demo.ts imports from SSoT...");

const SEED_DEMO_FILE = join(ROOT, "packages/db/src/seed-demo.ts");
const seedContent = readFileSync(SEED_DEMO_FILE, "utf8");

if (!seedContent.includes("qualifikationskatalogData")) {
  fail("packages/db/src/seed-demo.ts does not import from qualifikationskatalogData.ts!");
}
if (seedContent.includes("const QUALIFIKATIONSKATALOG_NRW = [")) {
  fail(
    "packages/db/src/seed-demo.ts defines a local QUALIFIKATIONSKATALOG_NRW array instead of importing from SSoT!"
  );
}

console.log("✓ DB seed-demo.ts consumes canonical SSoT directly.");

// ─── 5. Codebase Anti-Pattern Scanner ─────────────────────────────────────────
console.log("\n[5/5] Scanning codebase for hardcoded anti-patterns...");

function collectSourceFiles(dir) {
  const results = [];
  try {
    for (const entry of readdirSync(dir)) {
      if (
        entry === "node_modules" ||
        entry === "dist" ||
        entry === ".next" ||
        entry === ".git" ||
        entry.startsWith(".")
      ) {
        continue;
      }
      const full = join(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) {
        results.push(...collectSourceFiles(full));
      } else if (/\.(ts|tsx|js|mjs)$/.test(entry) && !entry.endsWith(".d.ts")) {
        results.push(full);
      }
    }
  } catch {
    // Ignore missing directories
  }
  return results;
}

const filesToScan = [
  ...collectSourceFiles(join(ROOT, "apps/api/src")),
  ...collectSourceFiles(join(ROOT, "apps/web/src")),
  ...collectSourceFiles(join(ROOT, "packages/db/src")),
];

// Patterns that MUST NOT occur:
// 1. pflegehilfskraft mapped to "PH" (with quotes, single or double)
const FORBIDDEN_PFLEGEHILFSKRAFT_PH = /pflegehilfskraft\s*:\s*["']PH["']/g;
// 2. Mapping to "PH" as a shortcode in user/staff routes or services
const FORBIDDEN_CODE_IS_PH = /(?:displayCode|targetCode|shortcode)\s*===\s*["']PH["']/g;
// 3. LEGACY_TO_CODE containing "PH"
const FORBIDDEN_LEGACY_TO_CODE_PH = /LEGACY_TO_CODE[^}]+["']PH["']/s;

for (const file of filesToScan) {
  const relPath = relative(ROOT, file);
  // Skip check script itself and test files that specifically test detection
  if (relPath.includes("check-qualifikationskatalog") || relPath.includes(".test.")) {
    continue;
  }

  const content = readFileSync(file, "utf8");

  if (FORBIDDEN_PFLEGEHILFSKRAFT_PH.test(content)) {
    fail(
      `Anti-pattern found in ${relPath}: 'pflegehilfskraft: "PH"' detected! Must map to "PH LG1".`
    );
  }

  if (FORBIDDEN_CODE_IS_PH.test(content)) {
    fail(
      `Anti-pattern found in ${relPath}: Comparison '=== "PH"' detected! Catalog has no "PH" code.`
    );
  }

  if (FORBIDDEN_LEGACY_TO_CODE_PH.test(content)) {
    fail(
      `Anti-pattern found in ${relPath}: LEGACY_TO_CODE with "PH" detected! Use SSoT resolveToCatalogCode().`
    );
  }
}

console.log(`✓ Scanned ${filesToScan.length} source files — 0 anti-patterns detected.`);

// ─── Final Summary ────────────────────────────────────────────────────────────
console.log("\n=============================================================");
if (FAILED) {
  console.error("❌ Qualifikationskatalog Guard FAILED! Fix the errors above.");
  process.exit(1);
} else {
  console.log("✅ Qualifikationskatalog Guard PASSED: SSoT enforced, 0% drift.");
  process.exit(0);
}
