#!/usr/bin/env node
/**
 * Static analysis guard: scans all Fastify route registrations in apps/api/src
 * and exits with code 1 if any HTTP method+path combination is registered more
 * than once. Catches the class of bugs that caused GRAAAAAA-2153, GRAAAAAA-2155,
 * GRAAAAAA-2191 (CrashLoopBackOff from duplicate Fastify routes).
 *
 * Runs as part of the lint-and-typecheck CI job — no DB or server required.
 */

import { readFileSync, readdirSync, statSync } from "fs";
import { join, relative } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(__dirname, "..");
const SCAN_DIR = join(ROOT, "apps/api/src");

// Match: .get('/path', .post('/path', etc. — any Fastify instance variable name.
// Uses a word boundary on the method so we don't match "target" or "digest".
const ROUTE_PATTERN =
  /\b(get|post|put|patch|delete|head|options)\s*\(\s*['"`](\/[^'"`,\s\\]+)/g;

/** Recursively collect .ts and .js files under dir, skipping node_modules. */
function collectFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (/\.(ts|js|mts|mjs)$/.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

const files = collectFiles(SCAN_DIR);

/** route key → list of file paths where it was seen */
const seen = new Map();

for (const file of files) {
  const src = readFileSync(file, "utf-8");
  // Reset lastIndex before each file.
  ROUTE_PATTERN.lastIndex = 0;
  let m;
  while ((m = ROUTE_PATTERN.exec(src)) !== null) {
    const method = m[1].toUpperCase();
    const path = m[2];
    const key = `${method} ${path}`;
    if (!seen.has(key)) seen.set(key, []);
    seen.get(key).push(relative(ROOT, file));
  }
}

let duplicates = 0;
for (const [route, locs] of seen) {
  if (locs.length > 1) {
    if (duplicates === 0) {
      console.error("\n❌  Duplicate Fastify routes detected:\n");
    }
    console.error(`  ${route}`);
    for (const loc of locs) {
      console.error(`    → ${loc}`);
    }
    console.error();
    duplicates++;
  }
}

if (duplicates > 0) {
  console.error(
    `Found ${duplicates} duplicate route(s). These cause Fastify to crash at startup (CrashLoopBackOff on staging).`
  );
  console.error("Remove or consolidate the duplicate registrations before merging.\n");
  process.exit(1);
}

console.log(`✅  No duplicate routes found across ${seen.size} unique route(s) in apps/api/src.`);
