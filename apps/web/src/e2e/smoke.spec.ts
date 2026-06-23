/**
 * CI Smoke Suite — verifies the app starts, key routes render, and no JS errors occur.
 *
 * These tests run on every PR (chromium only, no auth required).
 * They catch: blank pages, uncaught JS errors, broken imports, missing routes, 404s.
 *
 * Tests that require auth / real data live in full-care-flow.spec.ts and billing.e2e.ts,
 * which are gated to authenticated runs (nightly or staging).
 */

import { type Page, expect, test } from "@playwright/test";

const consoleErrors: string[] = [];

async function captureConsoleErrors(page: Page) {
  consoleErrors.length = 0;
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    consoleErrors.push(`[pageerror] ${err.message}`);
  });
}

test.describe("Smoke — App Startup & Key Routes", () => {
  test("login page renders without JS errors", async ({ page }) => {
    await captureConsoleErrors(page);

    const response = await page.goto("/login");
    expect(response?.status()).toBeLessThan(400);

    // Core form elements visible
    await expect(page.locator("form")).toBeVisible();
    await expect(page.locator('input[type="password"], input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();

    // No uncaught JS errors
    const fatalErrors = consoleErrors.filter(
      (e) =>
        !e.includes("favicon") && !e.includes("404") && !e.includes("net::ERR_CONNECTION_REFUSED") // API offline in CI is OK
    );
    expect(fatalErrors, `Uncaught JS errors on /login: ${fatalErrors.join(", ")}`).toHaveLength(0);
  });

  test("root / redirects to a known route (not blank/error)", async ({ page }) => {
    const response = await page.goto("/");
    // Either 200 (dashboard) or 3xx redirect — never 5xx
    expect(response?.status()).toBeLessThan(500);

    // Page has a non-empty body
    const bodyText = await page.locator("body").textContent();
    expect(bodyText?.trim().length).toBeGreaterThan(0);
  });

  test("/login has correct page title and no 404", async ({ page }) => {
    await page.goto("/login");
    // Title should not contain "404" or "Error"
    await expect(page).not.toHaveTitle(/404|Error|not found/i);
  });

  test("signup/onboarding route is reachable (not blank)", async ({ page }) => {
    const response = await page.goto("/signup");
    if (response) {
      expect(response.status()).toBeLessThan(500);
    }
    const bodyText = await page.locator("body").textContent();
    expect(bodyText?.trim().length).toBeGreaterThan(0);
  });
});

test.describe("Smoke — Mobile Viewport (Pflegekraft)", () => {
  test.use({ viewport: { width: 393, height: 851 } });

  test("login page is usable on mobile (Pixel 7 viewport)", async ({ page }) => {
    await captureConsoleErrors(page);
    await page.goto("/login");

    const submitButton = page.locator('button[type="submit"]');
    await expect(submitButton).toBeVisible();

    const box = await submitButton.boundingBox();
    if (box) {
      // Touch targets must be ≥44×44px
      expect(box.height, "Submit button too small for touch").toBeGreaterThanOrEqual(44);
    }

    const fatalErrors = consoleErrors.filter(
      (e) =>
        !e.includes("favicon") && !e.includes("404") && !e.includes("net::ERR_CONNECTION_REFUSED")
    );
    expect(fatalErrors).toHaveLength(0);
  });
});
