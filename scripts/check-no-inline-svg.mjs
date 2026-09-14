#!/usr/bin/env node
/**
 * Inline-<svg> linter (Brand-Regel GRAAAAAA-3651: Lucide-only icons).
 *
 * Catches raw `<svg>` JSX elements added to app/component code instead of using
 * lucide-react icon components. Root cause: GRAAAAAA-14557 — the Lucide-only rule
 * was documented but had no automated enforcement, so violations (Heroicons-style
 * inline paths) slipped through implementation and were only caught 2 manual
 * reviews later (GRAAAAAA-14520/14527).
 *
 * Scope: only NEW `<svg` occurrences introduced by a PR are flagged (diff-based),
 * not the pre-existing inline SVGs already in the codebase — retrofitting those is
 * a separate, larger cleanup and out of scope for closing the enforcement gap.
 *
 * Exceptions:
 *   - Files under an ALLOWLISTED_PATH (icon-primitive implementations, e.g. the
 *     lucide-compat shim, which legitimately renders raw <svg> to define icon
 *     components) are exempt entirely.
 *   - A specific line can be exempted with a marker comment on the same line or
 *     the line directly above: `{/* svg-lint-allow: reason * /}` (e.g. brand logo
 *     SVGs, illustrations — not icons).
 *
 * Usage:
 *   node scripts/check-no-inline-svg.mjs --pr     # CI mode: only check lines added in this PR
 *   node scripts/check-no-inline-svg.mjs --all    # Audit all matching files (exit 0, report only)
 *   node scripts/check-no-inline-svg.mjs <file…>  # Check specific file(s), whole-file scan
 */

import { execSync } from "child_process";
import { readFileSync, readdirSync, statSync } from "fs";
import { join, relative, resolve, sep } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(__dirname, "..");

// Directories in scope for the Lucide-only rule.
const SCOPE_DIRS = ["apps/web/src/components", "apps/web/src/app"];
const SCOPE_EXTENSIONS = [".tsx", ".jsx"];

// Icon-primitive implementations legitimately render raw <svg> to define the
// icon itself (compat shims, one-off brand icons) — not "usage" of an icon.
// Extending this list requires explicit review; prefer the inline
// `svg-lint-allow` marker for one-off exceptions (logos, illustrations) instead.
const ALLOWLISTED_PATHS = ["apps/web/src/components/icons/"];

const INLINE_ALLOW_MARKER = /svg-lint-allow/;

function isAllowlistedPath(relPath) {
  return ALLOWLISTED_PATHS.some((p) => relPath.startsWith(p));
}

function isInScope(relPath) {
  if (!SCOPE_EXTENSIONS.some((ext) => relPath.endsWith(ext))) return false;
  if (!SCOPE_DIRS.some((d) => relPath.startsWith(`${d}/`))) return false;
  return !isAllowlistedPath(relPath);
}

// ── Whole-file scan (used by --all and explicit file args) ─────────────────

function checkWholeFile(relPath, content) {
  const lines = content.split("\n");
  const violations = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/<svg\b/.test(lines[i])) continue;
    const sameLineAllowed = INLINE_ALLOW_MARKER.test(lines[i]);
    const prevLineAllowed = i > 0 && INLINE_ALLOW_MARKER.test(lines[i - 1]);
    if (sameLineAllowed || prevLineAllowed) continue;
    violations.push({ line: i + 1, text: lines[i].trim() });
  }
  return violations;
}

function collectScopedFiles() {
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
      } else {
        const rel = relative(ROOT, full).split(sep).join("/");
        if (isInScope(rel)) results.push(full);
      }
    }
  }
  for (const d of SCOPE_DIRS) walk(join(ROOT, d));
  return results;
}

// ── PR diff scan — only newly ADDED lines matter ────────────────────────────

/**
 * Returns a map of relPath -> [{ line, text }] for `<svg` occurrences on lines
 * ADDED (not context, not removed) by this PR, in scoped files.
 */
function prAddedSvgLines() {
  const baseBranch = process.env.GITHUB_BASE_REF || "develop";

  let diff;
  try {
    diff = execSync(`git diff --unified=0 origin/${baseBranch} HEAD -- ${SCOPE_DIRS.join(" ")}`, {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 50,
    });
  } catch (e) {
    try {
      diff = execSync(`git diff --unified=0 ${baseBranch} HEAD -- ${SCOPE_DIRS.join(" ")}`, {
        cwd: ROOT,
        encoding: "utf8",
        maxBuffer: 1024 * 1024 * 50,
      });
    } catch (e2) {
      if (process.env.GITHUB_BASE_REF) {
        console.warn(`⚠  Could not compute PR diff against ${baseBranch}: ${e2.message}`);
        console.warn("   Skipping inline-<svg> check (no PR context detected).");
        return {};
      }
      console.warn(`⚠  Could not compute PR diff against ${baseBranch}: ${e2.message}`);
      return {};
    }
  }

  const byFile = {};
  let currentFile = null;
  let newLineNum = 0;
  let prevAddedLine = null;

  for (const raw of diff.split("\n")) {
    if (raw.startsWith("+++ ")) {
      const m = raw.match(/^\+\+\+ b\/(.+)$/);
      currentFile = m ? m[1] : null;
      newLineNum = 0;
      prevAddedLine = null;
      continue;
    }
    if (raw.startsWith("@@ ")) {
      const m = raw.match(/\+(\d+)/);
      newLineNum = m ? parseInt(m[1], 10) - 1 : 0;
      prevAddedLine = null;
      continue;
    }
    if (!currentFile || !isInScope(currentFile)) continue;

    if (raw.startsWith("+") && !raw.startsWith("+++")) {
      newLineNum++;
      const text = raw.slice(1);
      if (/<svg\b/.test(text)) {
        const sameLineAllowed = INLINE_ALLOW_MARKER.test(text);
        const prevLineAllowed = prevAddedLine != null && INLINE_ALLOW_MARKER.test(prevAddedLine);
        if (!sameLineAllowed && !prevLineAllowed) {
          (byFile[currentFile] ||= []).push({ line: newLineNum, text: text.trim() });
        }
      }
      prevAddedLine = text;
    } else if (raw.startsWith("-") && !raw.startsWith("---")) {
      // removed line — doesn't advance newLineNum, doesn't reset prevAddedLine
    } else if (!raw.startsWith("\\")) {
      newLineNum++;
      prevAddedLine = null;
    }
  }

  return byFile;
}

// ── Main ─────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const mode = args.includes("--pr") ? "pr" : args.includes("--all") ? "all" : "files";

console.log(`\n🔍 Inline-<svg> check (Brand-Regel GRAAAAAA-3651, mode: ${mode})\n`);

if (mode === "pr") {
  const byFile = prAddedSvgLines();
  const files = Object.keys(byFile);
  const total = files.reduce((sum, f) => sum + byFile[f].length, 0);

  if (total === 0) {
    console.log("✓ No new inline <svg> elements introduced in this PR — OK\n");
    process.exit(0);
  }

  for (const f of files) {
    console.log(`\n  📄 ${f}`);
    for (const v of byFile[f]) {
      console.log(`     Line ${v.line}: ${v.text.slice(0, 120)}`);
    }
  }

  console.log(
    `\n❌ Found ${total} new inline <svg> element(s) across ${files.length} file(s).\n` +
      "   Use a lucide-react icon component instead of a raw <svg> tag (Brand-Regel GRAAAAAA-3651).\n" +
      "   Genuine exceptions (brand logos, illustrations — not icons): add a\n" +
      "   `{/* svg-lint-allow: <reason> */}` comment directly above the <svg> tag.\n" +
      "   Icon-primitive implementations belong under apps/web/src/components/icons/.\n"
  );
  process.exit(1);
}

const targetFiles =
  mode === "all" ? collectScopedFiles() : args.filter((a) => !a.startsWith("--")).map((a) => resolve(a));

if (targetFiles.length === 0) {
  console.log("No files specified.");
  process.exit(0);
}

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
  const rel = relative(ROOT, filePath).split(sep).join("/");
  const violations = checkWholeFile(rel, content);
  if (violations.length > 0) {
    fileResults.push({ rel, violations });
    totalViolations += violations.length;
  }
}

if (totalViolations === 0) {
  console.log(`✓ All ${targetFiles.length} file(s) checked — no inline <svg> found — OK\n`);
  process.exit(0);
}

for (const { rel, violations } of fileResults) {
  console.log(`\n  📄 ${rel}`);
  for (const v of violations) {
    console.log(`     Line ${v.line}: ${v.text.slice(0, 120)}`);
  }
}

const summary = `Found ${totalViolations} inline <svg> occurrence(s) across ${fileResults.length} file(s).`;

if (mode === "all") {
  console.log(`\n⚠  ${summary}`);
  console.log(
    "   Existing occurrences are grandfathered — this is a repo-wide audit, not a CI gate.\n" +
      "   New inline <svg> additions (in PR diffs) are blocked by CI via --pr mode.\n"
  );
  process.exit(0);
} else {
  console.log(`\n❌ ${summary}`);
  process.exit(1);
}
