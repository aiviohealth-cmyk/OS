#!/usr/bin/env tsx
/// <reference lib="dom" />
/**
 * KBV 116117 Live-Search Crawler (Playwright)
 *
 * Uses Playwright to query the 116117.de Arztsuche portal and
 * verify/supplement entries in doctors_directory.
 *
 * NOT for bulk import — use kbv-bulk-import.ts for that.
 * Use this to:
 *   1. Verify a specific LANR against the live 116117 portal
 *   2. Search for doctors by name/PLZ to augment missing entries
 *
 * Requires: pnpm dlx playwright install chromium
 *
 * Usage:
 *   pnpm dlx tsx src/seed/kbv-crawler.ts verify <lanr>
 *   pnpm dlx tsx src/seed/kbv-crawler.ts search <name> <plz>
 */

import { chromium } from "playwright";

const BASE_URL = "https://www.116117.de/arztsuche";

interface DoctorResult {
  name: string;
  fachgebiet?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  phone?: string;
  lanr?: string;
}

async function searchByName(name: string, plz?: string): Promise<DoctorResult[]> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (compatible; AivioHealth/1.0; research purposes; contact@aivio.health)",
    locale: "de-DE",
  });
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });

    // Fill name field
    const nameInput = page
      .locator('input[name*="name"], input[placeholder*="Name"], input[id*="name"]')
      .first();
    await nameInput.waitFor({ timeout: 10000 });
    await nameInput.fill(name);

    if (plz) {
      const plzInput = page
        .locator('input[name*="plz"], input[placeholder*="PLZ"], input[id*="plz"]')
        .first();
      const plzVisible = await plzInput.isVisible().catch(() => false);
      if (plzVisible) {
        await plzInput.fill(plz);
      }
    }

    // Submit search
    await page.locator('button[type="submit"], input[type="submit"]').first().click();
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});

    // Extract results — selectors are best-effort for 116117.de structure
    const results = await page.evaluate(() => {
      const items = document.querySelectorAll(
        '.result-item, .arzt-item, [class*="doctor"], [class*="arzt"]'
      );
      return Array.from(items).map((el) => {
        const getText = (selector: string): string | undefined =>
          el.querySelector(selector)?.textContent?.trim() ?? undefined;
        return {
          name: getText('[class*="name"], h3, h4') ?? el.textContent?.split("\n")[0]?.trim() ?? "",
          fachgebiet: getText('[class*="fach"], [class*="specialty"]'),
          address: getText('[class*="address"], [class*="adresse"]'),
          postalCode: undefined as string | undefined,
          city: undefined as string | undefined,
          phone: getText('[class*="phone"], [class*="telefon"]'),
          lanr: undefined as string | undefined,
        };
      });
    });

    return results.filter((r: DoctorResult) => r.name.length > 0);
  } finally {
    await browser.close();
  }
}

async function verifyLANR(lanr: string): Promise<DoctorResult | null> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (compatible; AivioHealth/1.0; research purposes; contact@aivio.health)",
    locale: "de-DE",
  });
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });

    // Try LANR-specific search if the field is available
    const lanrInput = page
      .locator('input[name*="lanr"], input[placeholder*="LANR"], input[id*="lanr"]')
      .first();
    const lanrVisible = await lanrInput.isVisible().catch(() => false);

    if (lanrVisible) {
      await lanrInput.fill(lanr);
      await page.locator('button[type="submit"]').first().click();
      await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});

      const results = await page.evaluate((lanrVal: string) => {
        const items = Array.from(
          document.querySelectorAll('.result-item, .arzt-item, [class*="doctor"]')
        );
        const match = items.find((el) => el.textContent?.includes(lanrVal));
        if (!match) return null;
        return {
          name: match.querySelector('[class*="name"]')?.textContent?.trim() ?? "",
          lanr: lanrVal,
          address: match.querySelector('[class*="address"]')?.textContent?.trim() ?? undefined,
          phone: match.querySelector('[class*="phone"]')?.textContent?.trim() ?? undefined,
        };
      }, lanr);

      return results;
    }

    return null;
  } finally {
    await browser.close();
  }
}

async function main() {
  const [, , command, ...args] = process.argv;

  if (command === "search") {
    const [name, plz] = args;
    if (!name) {
      console.error("Usage: kbv-crawler.ts search <name> [plz]");
      process.exit(1);
    }
    console.log(`Searching 116117.de for: "${name}"${plz ? ` PLZ ${plz}` : ""}...`);
    const results = await searchByName(name, plz);
    console.log(`Found ${results.length} results:`);
    results.forEach((r, i) => {
      console.log(`\n[${i + 1}] ${r.name}`);
      if (r.fachgebiet) console.log(`    Fachgebiet: ${r.fachgebiet}`);
      if (r.address) console.log(`    Adresse: ${r.address}`);
      if (r.phone) console.log(`    Telefon: ${r.phone}`);
    });
  } else if (command === "verify") {
    const [lanr] = args;
    if (!lanr) {
      console.error("Usage: kbv-crawler.ts verify <lanr>");
      process.exit(1);
    }
    console.log(`Verifying LANR ${lanr} against 116117.de...`);
    const result = await verifyLANR(lanr);
    if (result) {
      console.log("Found:", JSON.stringify(result, null, 2));
    } else {
      console.log("Not found or LANR search not supported on this portal.");
    }
  } else {
    console.error("Usage: kbv-crawler.ts <search|verify> [args...]");
    process.exit(1);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Crawler error:", err.message);
  process.exit(1);
});
