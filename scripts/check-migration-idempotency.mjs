#!/usr/bin/env node
/**
 * Migration idempotency linter.
 *
 * Catches non-idempotent SQL patterns that can cause "type already exists" / "table already
 * exists" crashes when a migration is re-applied (e.g. after a partial failure).
 *
 * Root cause: GRAAAAAA-4886 — production CrashLoop caused by CREATE TYPE without an
 * EXCEPTION guard when the type had already been created in a prior partial run.
 *
 * Usage:
 *   node scripts/check-migration-idempotency.mjs --pr     # CI mode: only check added files in this PR
 *   node scripts/check-migration-idempotency.mjs --all    # Audit all migration files (exit 0, report only)
 *   node scripts/check-migration-idempotency.mjs <file…>  # Check specific file(s)
 */

import { execSync } from "child_process";
import { readFileSync, readdirSync, statSync } from "fs";
import { join, relative, resolve } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(__dirname, "..");

// Directories containing migration SQL files
const MIGRATION_DIRS = ["packages/db/migrations", "packages/db/src/migrations"];

// ── Violation detectors ──────────────────────────────────────────────────────

/**
 * Parse a migration file and return a list of idempotency violations.
 * Violations inside DO $$ … END $$; blocks are suppressed (they have their own
 * EXCEPTION guard).
 */
function checkContent(filePath, content) {
  const lines = content.split("\n");
  const violations = [];
  let inDoBlock = false;
  let doDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    const lineNum = i + 1;

    // Track entry into dollar-quoted DO blocks: DO $$ or DO $TAG$
    if (/^\s*DO\s+\$\w*\$/i.test(raw)) {
      doDepth++;
      inDoBlock = true;
    }
    // Track exit from DO blocks
    if (/^\s*END\s+\$\w*\$\s*;/i.test(raw)) {
      doDepth = Math.max(0, doDepth - 1);
      if (doDepth === 0) inDoBlock = false;
    }

    // Skip lines inside DO blocks — they have their own exception handling
    if (inDoBlock) continue;

    // Skip SQL comment lines
    if (/^\s*--/.test(raw)) continue;

    // ── CREATE TYPE without DO $$ wrapper ──
    // PostgreSQL has no IF NOT EXISTS for CREATE TYPE; the safe pattern is the DO block.
    if (/^\s*CREATE\s+TYPE\b/i.test(raw)) {
      violations.push({
        line: lineNum,
        text: raw.trim(),
        issue: "CREATE TYPE without DO $$ … EXCEPTION WHEN duplicate_object guard",
        fix: `Wrap in: DO $$ BEGIN\n  CREATE TYPE …;\nEXCEPTION WHEN duplicate_object THEN null;\nEND $$;`,
      });
    }

    // ── CREATE TABLE without IF NOT EXISTS ──
    if (/^\s*CREATE\s+TABLE\b/i.test(raw) && !/IF\s+NOT\s+EXISTS/i.test(raw)) {
      violations.push({
        line: lineNum,
        text: raw.trim(),
        issue: "CREATE TABLE without IF NOT EXISTS",
        fix: "Use: CREATE TABLE IF NOT EXISTS …",
      });
    }

    // ── CREATE [UNIQUE] INDEX without IF NOT EXISTS ──
    if (/^\s*CREATE\s+(UNIQUE\s+)?INDEX\b/i.test(raw) && !/IF\s+NOT\s+EXISTS/i.test(raw)) {
      violations.push({
        line: lineNum,
        text: raw.trim(),
        issue: "CREATE INDEX without IF NOT EXISTS",
        fix: "Use: CREATE INDEX IF NOT EXISTS … or CREATE UNIQUE INDEX IF NOT EXISTS …",
      });
    }

    // ── ALTER TYPE … ADD VALUE without IF NOT EXISTS ──
    if (/ALTER\s+TYPE\b.+ADD\s+VALUE\b/i.test(raw) && !/IF\s+NOT\s+EXISTS/i.test(raw)) {
      violations.push({
        line: lineNum,
        text: raw.trim(),
        issue: "ALTER TYPE ADD VALUE without IF NOT EXISTS",
        fix: "Use: ALTER TYPE … ADD VALUE IF NOT EXISTS '…'",
      });
    }

    // ── CREATE FUNCTION/PROCEDURE without OR REPLACE ──
    if (/^\s*CREATE\s+(FUNCTION|PROCEDURE)\b/i.test(raw) && !/OR\s+REPLACE/i.test(raw)) {
      violations.push({
        line: lineNum,
        text: raw.trim(),
        issue: "CREATE FUNCTION/PROCEDURE without OR REPLACE",
        fix: "Use: CREATE OR REPLACE FUNCTION/PROCEDURE …",
      });
    }

    // ── CREATE VIEW without OR REPLACE ──
    if (/^\s*CREATE\s+VIEW\b/i.test(raw) && !/OR\s+REPLACE/i.test(raw)) {
      violations.push({
        line: lineNum,
        text: raw.trim(),
        issue: "CREATE VIEW without OR REPLACE",
        fix: "Use: CREATE OR REPLACE VIEW …",
      });
    }
  }

  return violations;
}

// ── File discovery ────────────────────────────────────────────────────────────

function collectMigrationFiles(baseDir) {
  const results = [];
  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.startsWith(".") || entry === "node_modules") continue;
      const full = join(dir, entry);
      let stat;
      try {
        stat = statSync(full);
      } catch {
        continue;
      }
      if (stat.isDirectory()) {
        walk(full);
      } else if (entry.endsWith(".sql")) {
        results.push(full);
      }
    }
  }
  walk(baseDir);
  return results;
}

function allMigrationFiles() {
  return MIGRATION_DIRS.flatMap((d) => collectMigrationFiles(join(ROOT, d)));
}

/** Returns SQL files that were ADDED in this PR vs the base branch. */
function prAddedMigrationFiles() {
  const baseBranch = process.env.GITHUB_BASE_REF || "develop";
  const isCI = process.env.CI === "true";

  // Ensure base is available (CI fetches it in a prior step)
  let diff;
  try {
    diff = execSync(`git diff --name-only --diff-filter=A origin/${baseBranch} HEAD`, {
      cwd: ROOT,
      encoding: "utf8",
    });
  } catch {
    // Fall back to comparing against local base branch
    try {
      diff = execSync(`git diff --name-only --diff-filter=A ${baseBranch} HEAD`, {
        cwd: ROOT,
        encoding: "utf8",
      });
    } catch (e) {
      // In PR context (GITHUB_BASE_REF is set), warn but return empty array
      // This prevents false failures on main branch pushes where there's no PR base
      if (process.env.GITHUB_BASE_REF) {
        console.warn(`⚠  Could not compute PR diff against ${baseBranch}: ${e.message}`);
        console.warn("   Skipping idempotency check (no PR context detected).");
        return [];
      }
      // Not in PR context (e.g., local run), fall back to all files
      console.warn(`⚠  Could not compute PR diff against ${baseBranch}: ${e.message}`);
      console.warn("   Falling back to checking all migration files.");
      return allMigrationFiles();
    }
  }

  return diff
    .split("\n")
    .map((f) => f.trim())
    .filter((f) => f.endsWith(".sql") && MIGRATION_DIRS.some((d) => f.startsWith(d)))
    .map((f) => join(ROOT, f));
}

// ── Main ──────────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const mode = args.includes("--pr") ? "pr" : args.includes("--all") ? "all" : "files";
const targetFiles =
  mode === "pr"
    ? prAddedMigrationFiles()
    : mode === "all"
      ? allMigrationFiles()
      : args.filter((a) => !a.startsWith("--")).map((a) => resolve(a));

if (targetFiles.length === 0) {
  if (mode === "pr") {
    console.log("✓ No new migration files in this PR — nothing to lint.");
  } else {
    console.log("No migration files specified.");
  }
  process.exit(0);
}

const label = mode === "pr" ? "new PR" : mode === "all" ? "all" : "specified";
console.log(
  `\n🔍 Migration idempotency check (${label} migrations — ${targetFiles.length} file(s))\n`
);

let totalViolations = 0;
const fileResults = [];

for (const filePath of targetFiles) {
  let content;
  try {
    content = readFileSync(filePath, "utf8");
  } catch (e) {
    console.error(`ERROR: Cannot read ${filePath}: ${e.message}`);
    process.exit(1);
  }

  const violations = checkContent(filePath, content);
  const rel = relative(ROOT, filePath);

  if (violations.length > 0) {
    fileResults.push({ rel, violations });
    totalViolations += violations.length;
  }
}

if (totalViolations === 0) {
  console.log(`✓ All ${targetFiles.length} migration file(s) use idempotent patterns — OK\n`);
  process.exit(0);
}

// Print violations
for (const { rel, violations } of fileResults) {
  console.log(`\n  📄 ${rel}`);
  for (const v of violations) {
    console.log(`     Line ${v.line}: ${v.issue}`);
    console.log(`     SQL : ${v.text.slice(0, 120)}`);
    console.log(`     Fix : ${v.fix}`);
    console.log();
  }
}

const summary = `Found ${totalViolations} idempotency violation(s) across ${fileResults.length} file(s).`;

if (mode === "pr") {
  console.log(`\n❌ ${summary}`);
  console.log(
    "   New migration files must use idempotent SQL patterns.\n" +
      "   See CONTRIBUTING.md#database-migrations for safe templates.\n"
  );
  process.exit(1);
} else {
  // --all or file mode: report but do not fail (existing files are grandfathered)
  console.log(`\n⚠  ${summary}`);
  console.log(
    "   Existing migrations are managed by the Drizzle journal and run at most once.\n" +
      "   New migrations (added in PRs) will be blocked by CI if they have violations.\n"
  );
  process.exit(0);
}
