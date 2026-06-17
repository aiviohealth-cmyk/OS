/**
 * Brand Guide CSS Compliance — CI Token Checker
 *
 * Verifies that CSS custom property values deployed to staging match the canonical
 * token spec defined in BRAND_RULES.md (Brand Guide v1.0.17).
 *
 * Motivation: 60–70% of GD review cycles catch standard compliance failures
 * (wrong rgba shadow values, wrong font-size, wrong border-radius).
 * This test automates those checks so GD reviews only cover creative edge-cases.
 *
 * No auth required — navigates to /login which loads all global CSS on :root.
 *
 * Run manually:
 *   pnpm --filter=web exec playwright test tests/bg-compliance.spec.ts --project=chromium
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";

// ---------------------------------------------------------------------------
// Parse BRAND_RULES.md
// Format: lines matching `--token-name: value` (ignores headers, blank lines)
// ---------------------------------------------------------------------------

function parseBrandRules(md: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const line of md.split("\n")) {
    const m = line.match(/^(--[\w-]+):\s+(.+)$/);
    if (m) {
      const token = m[1];
      const value = m[2];
      if (token && value) tokens.set(token, value.trim());
    }
  }
  return tokens;
}

const BRAND_RULES_PATH = join(__dirname, "..", "BRAND_RULES.md");
const BRAND_TOKENS = parseBrandRules(readFileSync(BRAND_RULES_PATH, "utf-8"));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface TokenViolation {
  selector: string;
  token: string;
  expected: string;
  actual: string;
}

function formatViolations(violations: TokenViolation[]): string {
  return violations
    .map(
      (v) =>
        `  ${v.selector} → ${v.token}\n    expected: "${v.expected}"\n    actual:   "${v.actual}"`
    )
    .join("\n");
}

async function checkRootTokens(
  page: Page,
  tokenFilter?: (token: string) => boolean
): Promise<TokenViolation[]> {
  const entries = [...BRAND_TOKENS.entries()].filter(
    ([token]) => !tokenFilter || tokenFilter(token)
  );

  return page.evaluate((tokenEntries: [string, string][]) => {
    const style = getComputedStyle(document.documentElement);
    const violations: { selector: string; token: string; expected: string; actual: string }[] = [];
    for (const [token, expected] of tokenEntries) {
      const actual = style.getPropertyValue(token).trim();
      if (actual !== expected) {
        violations.push({ selector: ":root", token, expected, actual });
      }
    }
    return violations;
  }, entries);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe("Brand Guide CSS Compliance", () => {
  test.beforeEach(async ({ page }) => {
    // /login renders global CSS on :root without requiring authentication
    await page.goto("/login", { waitUntil: "domcontentloaded" });
  });

  test("Kap.02 — Core Brand Colors match BRAND_RULES.md", async ({ page }) => {
    const violations = await checkRootTokens(
      page,
      (t) =>
        t.startsWith("--brand-") ||
        t.startsWith("--color-") ||
        t.startsWith("--status-success") ||
        t.startsWith("--surface-") ||
        t.startsWith("--text-primary-dark") ||
        t.startsWith("--white") ||
        t.startsWith("--gray-")
    );

    expect(
      violations,
      violations.length > 0
        ? `\nKap.02 Brand Color violations (${violations.length}):\n${formatViolations(violations)}`
        : undefined
    ).toHaveLength(0);
  });

  test("Kap.09 — Border Radius Scale matches BRAND_RULES.md", async ({ page }) => {
    const violations = await checkRootTokens(
      page,
      (t) => t.startsWith("--radius-") || t === "--ai-border-radius"
    );

    expect(
      violations,
      violations.length > 0
        ? `\nKap.09 Border Radius violations (${violations.length}):\n${formatViolations(violations)}`
        : undefined
    ).toHaveLength(0);
  });

  test("Kap.13 — Elevation rgba values match BRAND_RULES.md", async ({ page }) => {
    const violations = await checkRootTokens(page, (t) => t.startsWith("--elev-"));

    expect(
      violations,
      violations.length > 0
        ? `\nKap.13 Elevation violations (${violations.length}):\n${formatViolations(violations)}`
        : undefined
    ).toHaveLength(0);
  });

  test("Kap.22H — Status Pill Colors match BRAND_RULES.md", async ({ page }) => {
    const violations = await checkRootTokens(page, (t) => t.startsWith("--status-"));

    expect(
      violations,
      violations.length > 0
        ? `\nKap.22H Status Color violations (${violations.length}):\n${formatViolations(violations)}`
        : undefined
    ).toHaveLength(0);
  });

  test("Kap.27 — Density mode font-size & spacing match BRAND_RULES.md", async ({ page }) => {
    const violations = await checkRootTokens(
      page,
      (t) => t.startsWith("--row-") || t.startsWith("--density-")
    );

    expect(
      violations,
      violations.length > 0
        ? `\nKap.27 Density violations (${violations.length}):\n${formatViolations(violations)}`
        : undefined
    ).toHaveLength(0);
  });

  test("Kap.32 — Motion token values match BRAND_RULES.md", async ({ page }) => {
    const violations = await checkRootTokens(page, (t) => t.startsWith("--motion-"));

    expect(
      violations,
      violations.length > 0
        ? `\nKap.32 Motion violations (${violations.length}):\n${formatViolations(violations)}`
        : undefined
    ).toHaveLength(0);
  });

  // Comprehensive sweep — single failure output covers all chapters
  test("full BRAND_RULES.md sweep — all chapters", async ({ page }) => {
    const violations = await checkRootTokens(page);

    if (violations.length > 0) {
      throw new Error(
        `\nBrand Guide CSS violations detected (${violations.length} total):\n${formatViolations(violations)}\n\nTo fix: update apps/web/src/styles/tokens.css to match BRAND_RULES.md, or update BRAND_RULES.md if the Brand Guide has legitimately changed.`
      );
    }
  });
});
