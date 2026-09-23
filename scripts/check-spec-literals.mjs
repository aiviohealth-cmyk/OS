#!/usr/bin/env node

/**
 * check-spec-literals.mjs — CI-Spec-Literal-Checks (GRAAAAAA-15871)
 *
 * Automatisierte Prüfungen für die 5 wiederkehrenden Abweichungs-Kategorien,
 * die bisher nur durch menschlichen Review entdeckt wurden.
 *
 * Modes:
 *   --pr           PR-diff-basiert: nur neue Verstöße in geänderten Zeilen (CI-Mode, exit 1 bei Fund)
 *   --all          Repo-weites Audit: alle Verstöße auflisten (exit 0, informativ)
 *   <file...>      Explizite Dateien ganz prüfen (exit 1 bei Fund)
 *
 * 5 Kategorien:
 *   CAT-1  Desktop-Grid ohne Mobile-Fallback (grid-cols-N, N≥2, ohne responsive Override)
 *   CAT-2  Border-Radius-Token-Verstoß (rounded-[*] nicht im Token-Set {4,6,8,10,16,9999}px)
 *   CAT-3  Touch-Target <44px auf interaktiven Elementen
 *   CAT-4  onClick ohne role/tabIndex auf Nicht-Button-Elementen
 *   CAT-5  Dialog/Missing-ARIA: Dialog-Komponenten ohne aria-labelledby/aria-label
 */

import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { resolve, relative } from "node:path";

const SCOPE_DIRS = ["apps/web/src/components", "apps/web/src/app"];

const VALID_RADIUS_TOKENS = new Set(["4", "6", "8", "10", "16", "9999"]);
const DECORATIVE_RADIUS = new Set(["2", "3"]);
const MIN_TOUCH_TARGET_PX = 44;

const TARGET_SHA = process.env.CI_SHA || "HEAD";
const BRANCH_BASE =
  process.env.CI_BRANCH_BASE ||
  (process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : "origin/develop");
const REPO_ROOT = resolve(import.meta.dirname, "..");

function relativePath(abs) {
  const rel = relative(REPO_ROOT, abs);
  return rel.startsWith("../") ? abs : rel;
}

function readFile(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

function getPrDiffedFiles(baseBranch) {
  const candidates = [baseBranch, `origin/${baseBranch}`, "origin/develop", "develop", "HEAD~1"];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const raw = execSync(
        `git diff --unified=0 ${candidate} HEAD -- ${SCOPE_DIRS.map((d) => `'${d}/'`).join(" ")}`,
        {
          encoding: "utf8",
          maxBuffer: 10 * 1024 * 1024,
          cwd: REPO_ROOT,
          stdio: ["pipe", "pipe", "pipe"],
        }
      );
      return raw;
    } catch {
      // try next candidate
    }
  }
  return "";
}

function globTsxFiles(dirs) {
  try {
    const raw = execSync(
      `find ${dirs.map((d) => `'${d}'`).join(" ")} -name '*.tsx' -o -name '*.ts' -o -name '*.jsx' 2>/dev/null`,
      { encoding: "utf8", maxBuffer: 50 * 1024 * 1024, cwd: REPO_ROOT }
    );
    return raw.split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Parse git diff output into a map of filename -> Set of changed line numbers (only additions)
 */
function parseDiffAddedLines(diffText) {
  const fileLines = new Map();
  let currentFile = null;
  let currentLineNum = null;

  for (const line of diffText.split("\n")) {
    const fileMatch = line.match(/^\+\+\+ b\/(.+)$/);
    if (fileMatch) {
      currentFile = fileMatch[1];
      if (!fileLines.has(currentFile)) {
        fileLines.set(currentFile, new Set());
      }
      continue;
    }

    const hunkMatch = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      currentLineNum = Number.parseInt(hunkMatch[1], 10);
      continue;
    }

    if (line.startsWith("+") && !line.startsWith("+++")) {
      if (currentFile && currentLineNum !== null) {
        fileLines.get(currentFile)?.add(currentLineNum);
        currentLineNum++;
      }
    } else if (!line.startsWith("-")) {
      if (currentFile && currentLineNum !== null) {
        currentLineNum++;
      }
    }
  }

  return fileLines;
}

// ─── Check Functions ───────────────────────────────────────────────

/**
 * CAT-1: Desktop-Grid ohne Mobile-Fallback
 * Meldet `grid-cols-N` (N≥2) ohne `grid-cols-1` oder responsive Override
 * in derselben className.
 */
function checkGridMobileFallback(content, filePath) {
  const violations = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    const classMatches = [
      ...line.matchAll(/className="([^"]*)"/g),
      ...line.matchAll(/className='([^']*)'/g),
      ...line.matchAll(/className=\{`([^`]*)`\}/g),
    ];

    for (const m of classMatches) {
      const classStr = m[1];
      const gridMatches = classStr.match(/grid-cols-(\d+)/g);
      if (!gridMatches) continue;

      const hasBaseGridCols1 = /\bgrid-cols-1\b/.test(classStr);
      const hasResponsiveOverride = /(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg):grid-cols-/.test(
        classStr
      );

      for (const gm of gridMatches) {
        const num = Number.parseInt(gm.replace("grid-cols-", ""), 10);
        const prefixMatch = classStr.match(new RegExp(`(${gm})`));
        if (!prefixMatch) continue;

        const beforeCol = classStr.substring(0, prefixMatch.index);
        const hasColPrefix = /(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg):$/.test(beforeCol);

        if (num >= 2 && !hasColPrefix && !hasBaseGridCols1 && !hasResponsiveOverride) {
          violations.push({
            cat: "CAT-1",
            desc: `Desktop-Grid "${gm}" ohne Mobile-Fallback. Sollte "grid-cols-1 ${gm}" sein oder mit responsive Breakpoint.`,
            line: lineNum,
          });
        }
      }
    }
  }
  return violations;
}

/**
 * CAT-2: Border-Radius-Token-Verstoß
 * Meldet `rounded-[Npx]` wo N nicht im validen Token-Set ist.
 * Ignoriert dekorative Werte (2, 3) die für Akzente/Indikatoren genutzt werden.
 */
function checkBorderRadiusTokens(content, filePath) {
  const violations = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    const arbitaryRadiusMatches = line.matchAll(/rounded-\[(\d+)px\]/g);
    for (const m of arbitaryRadiusMatches) {
      const value = m[1];
      if (VALID_RADIUS_TOKENS.has(value)) continue;
      if (DECORATIVE_RADIUS.has(value)) continue;
      violations.push({
        cat: "CAT-2",
        desc: `Border-Radius "rounded-[${value}px]" ist kein Token-Wert. Erlaubt: 4, 6, 8, 10, 16, 9999.`,
        line: lineNum,
      });
    }

    const inlineRadiusMatches = line.matchAll(/borderRadius:\s*["'](\d+)px["']/g);
    for (const m of inlineRadiusMatches) {
      const value = m[1];
      if (VALID_RADIUS_TOKENS.has(value)) continue;
      if (DECORATIVE_RADIUS.has(value)) continue;
      violations.push({
        cat: "CAT-2",
        desc: `Inline borderRadius: "${value}px" ist kein Token-Wert. Erlaubt: 4, 6, 8, 10, 16, 9999.`,
        line: lineNum,
      });
    }
  }
  return violations;
}

/**
 * CAT-3: Touch-Target <44px auf interaktiven Elementen
 * Meldet Elemente mit onClick, role="button" oder <button mit
 * expliziter Höhe/Width <44px ohne min-h/min-w Kompensation.
 */
function checkTouchTargets(content, filePath) {
  const violations = [];
  const lines = content.split("\n");

  const interactivePatterns = [
    /<button\b[^>]*className="([^"]*)"[^>]*>/g,
    /className="([^"]*)"[^>]*\bonClick=/g,
    /\bonClick=[^>]*className="([^"]*)"/g,
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    let minClassStr = null;
    for (const pattern of interactivePatterns) {
      const m = [...line.matchAll(pattern)];
      for (const match of m) {
        minClassStr = match[1];
        break;
      }
      if (minClassStr) break;
    }
    if (!minClassStr) continue;

    const hMatches = minClassStr.match(/h-\[(\d+)px\]|h-(\d+)(?:\b|$)/);
    const minHMatches = minClassStr.match(/min-h-\[(\d+)px\]|min-h-(\d+)(?:\b|$)/);

    let hasInsufficientHeight = false;
    if (hMatches) {
      const hVal = Number.parseInt(hMatches[1] || hMatches[2], 10);
      if (hVal < MIN_TOUCH_TARGET_PX) {
        const minHVal = minHMatches ? Number.parseInt(minHMatches[1] || minHMatches[2], 10) : 0;
        if (minHVal < MIN_TOUCH_TARGET_PX || !minHMatches) {
          hasInsufficientHeight = true;
        }
      }
    }

    if (hasInsufficientHeight) {
      violations.push({
        cat: "CAT-3",
        desc: `Touch-Target <${MIN_TOUCH_TARGET_PX}px auf interaktivem Element. Mindestens min-h-[${MIN_TOUCH_TARGET_PX}px] erforderlich.`,
        line: lineNum,
      });
    }
  }

  // Multiline JSX detection: <button on line N, className on line N+1+
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (!line.match(/^\s*<button\b/)) continue;
    if (line.match(/className=/)) continue;

    let depth = 0;
    for (let j = i; j < lines.length; j++) {
      for (const ch of lines[j]) {
        if (ch === "<") depth++;
        else if (ch === ">") depth--;
      }
      if (depth <= 0) break;

      const clMatch = lines[j].match(/className="([^"]*)"/);
      if (clMatch) {
        const classStr = clMatch[1];
        const hMatches = classStr.match(/h-\[(\d+)px\]|h-(\d+)(?:\b|$)/);
        const minHMatches = classStr.match(/min-h-\[(\d+)px\]|min-h-(\d+)(?:\b|$)/);

        if (hMatches) {
          const hVal = Number.parseInt(hMatches[1] || hMatches[2], 10);
          if (hVal < MIN_TOUCH_TARGET_PX) {
            const minHVal = minHMatches ? Number.parseInt(minHMatches[1] || minHMatches[2], 10) : 0;
            if (minHVal < MIN_TOUCH_TARGET_PX || !minHMatches) {
              violations.push({
                cat: "CAT-3",
                desc: `Touch-Target <${MIN_TOUCH_TARGET_PX}px auf interaktivem Element (multiline). Mindestens min-h-[${MIN_TOUCH_TARGET_PX}px] erforderlich.`,
                line: lineNum,
              });
            }
          }
        }
        break;
      }
    }
  }

  return violations;
}

/**
 * CAT-4: onClick ohne role/tabIndex auf Nicht-Button-Elementen
 * Meldet <div>, <span>, <li> mit onClick aber ohne role= oder tabIndex=
 */
function checkInteractiveRole(content, filePath) {
  const violations = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (!/\bonClick\s*=/.test(line)) continue;

    const hasRole = /\brole\s*=/.test(line);
    const hasTabIndex = /\btabIndex\s*=/.test(line);
    const isButton = line.trim().startsWith("<button") || line.trim().startsWith("<a ");
    const isInput =
      line.trim().startsWith("<input") ||
      line.trim().startsWith("<select") ||
      line.trim().startsWith("<textarea");

    if (hasRole || hasTabIndex || isButton || isInput) continue;

    const isNonInteractiveTag =
      /^\s*<(?:div|span|li|td|tr|p|section|article|header|footer|nav|main|aside)\b/.test(line);
    if (!isNonInteractiveTag) continue;

    violations.push({
      cat: "CAT-4",
      desc: `onClick auf Nicht-Button Element ohne role="button" und tabIndex={0}. Barrierefreiheit (WCAG 2.1).`,
      line: lineNum,
    });
  }
  return violations;
}

/**
 * CAT-5: Dialog ohne aria-labelledby/aria-label
 * Meldet <Dialog oder <Modal JSX ohne aria-labelledby oder aria-label
 */
function checkDialogAria(content, filePath) {
  const violations = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (!/(?:\bDialog\b|\bModal\b)\s/.test(line)) continue;
    if (!/<(?:Dialog|Modal)\b/.test(line)) continue;

    const hasAriaLabelledby = /aria-labelledby/.test(line);
    const hasAriaLabel = /aria-label/.test(line);

    if (!hasAriaLabelledby && !hasAriaLabel) {
      violations.push({
        cat: "CAT-5",
        desc: "Dialog/Modal-Komponente ohne aria-labelledby oder aria-label. Barrierefreiheit erforderlich.",
        line: lineNum,
      });
    }
  }
  return violations;
}

// ─── Runner ─────────────────────────────────────────────────────────

function checkFile(filePath, changedLines) {
  const absPath = resolve(REPO_ROOT, filePath);
  const content = readFile(absPath);
  if (!content) return [];

  const allViolations = [
    ...checkGridMobileFallback(content, filePath),
    ...checkBorderRadiusTokens(content, filePath),
    ...checkTouchTargets(content, filePath),
    ...checkInteractiveRole(content, filePath),
    ...checkDialogAria(content, filePath),
  ];

  if (changedLines !== null && changedLines !== undefined) {
    return allViolations.filter((v) => changedLines.has(v.line));
  }

  return allViolations;
}

function formatOutput(violations, filePath, mode) {
  const grouped = {};
  for (const v of violations) {
    if (!grouped[v.cat]) grouped[v.cat] = [];
    grouped[v.cat].push(v);
  }

  for (const [cat, vs] of Object.entries(grouped)) {
    console.log(`\n📋 ${cat} (${vs.length} Verstoß/Verstöße) in ${relativePath(filePath)}:`);
    for (const v of vs) {
      console.log(`  Zeile ${v.line}: ${v.desc}`);
    }
  }
}

function main() {
  const args = process.argv.slice(2);

  if (args.includes("--pr")) {
    console.log("🔍 check-spec-literals: PR-diff Scan (nur neue Verstöße)...\n");

    const diffText = getPrDiffedFiles(BRANCH_BASE);
    const changedLines = parseDiffAddedLines(diffText);
    const diffedFiles = Array.from(changedLines.keys()).filter((f) => /\.(tsx|ts|jsx|js)$/.test(f));

    if (diffedFiles.length === 0) {
      console.log("✅ Keine .tsx/.ts-Dateien im Diff → keine Prüfung nötig.");
      process.exit(0);
    }

    console.log(`📁 ${diffedFiles.length} geänderte Datei(en) werden geprüft.\n`);

    let totalViolations = 0;
    let filesWithViolations = 0;

    for (const file of diffedFiles) {
      const changedSet = changedLines.get(file);
      if (!changedSet || changedSet.size === 0) continue;

      const violations = checkFile(file, changedSet);
      if (violations.length > 0) {
        formatOutput(violations, file, "--pr");
        totalViolations += violations.length;
        filesWithViolations++;
      }
    }

    if (totalViolations === 0) {
      console.log("✅ Alle Spec-Literal-Checks bestanden! Keine neuen Verstöße.");
      process.exit(0);
    } else {
      const categorySummary = {};
      console.log(
        `\n❌ ${totalViolations} neue Spec-Literal-Verstöße in ${filesWithViolations} Datei(en).`
      );
      console.log("   Bitte vor dem Merge beheben.\n");
      console.log("   Details: scripts/check-spec-literals.mjs (GRAAAAAA-15871)");
      process.exit(1);
    }
  } else if (args.includes("--all")) {
    console.log("🔍 check-spec-literals: Vollständiges Repo-Audit...\n");

    const files = globTsxFiles(SCOPE_DIRS);
    console.log(`📁 ${files.length} Dateien werden geprüft.\n`);

    let totalViolations = 0;
    let filesWithViolations = 0;
    const catCounts = {};

    for (const file of files) {
      const violations = checkFile(file, null);
      if (violations.length > 0) {
        formatOutput(violations, file, "--all");
        totalViolations += violations.length;
        filesWithViolations++;
        for (const v of violations) {
          catCounts[v.cat] = (catCounts[v.cat] || 0) + 1;
        }
      }
    }

    console.log("\n📊 Zusammenfassung:");
    console.log(`   Dateien mit Verstößen: ${filesWithViolations}/${files.length}`);
    console.log(`   Gesamtverstöße: ${totalViolations}`);
    for (const [cat, count] of Object.entries(catCounts).sort()) {
      console.log(`   ${cat}: ${count}`);
    }

    console.log("\n✅ --all Audit abgeschlossen (exit 0, informativ).");
    process.exit(0);
  } else if (args.length > 0) {
    console.log("🔍 check-spec-literals: Explizite Datei-Prüfung...\n");

    let totalViolations = 0;
    for (const file of args) {
      const violations = checkFile(file, null);
      if (violations.length > 0) {
        formatOutput(violations, file, "file");
        totalViolations += violations.length;
      } else {
        console.log(`✅ ${file}: Keine Verstöße.`);
      }
    }

    console.log(
      `\n${totalViolations > 0 ? `❌ ${totalViolations} Verstöße gefunden.` : "✅ Alle Checks bestanden."}`
    );
    process.exit(totalViolations > 0 ? 1 : 0);
  } else {
    console.log("Usage: node check-spec-literals.mjs [--pr | --all | <file...>]");
    console.log("  --pr    PR-diff Scan (CI-Mode, exit 1 bei Fund)");
    console.log("  --all   Vollständiges Repo-Audit (exit 0, informativ)");
    console.log("  <file>  Explizite Dateien prüfen (exit 1 bei Fund)");
    process.exit(0);
  }
}

main();
