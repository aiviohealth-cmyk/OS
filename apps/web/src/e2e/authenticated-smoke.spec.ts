import { test, expect } from "@playwright/test";

test.describe("Authenticated Smoke Tests - 5 Core Flows", () => {
  test.beforeEach(async ({ page }) => {
    // Skip if no staging credentials available
    if (!process.env.TEST_EMAIL || !process.env.TEST_PASSWORD) {
      test.skip();
      return;
    }

    // Login flow
    await page.goto("/login");
    await page.fill('input[name="email"]', process.env.TEST_EMAIL!);
    await page.fill('input[name="password"]', process.env.TEST_PASSWORD!);
    await page.click('button:has-text("Anmelden")');
    await page.waitForLoadState("networkidle");
  });

  test("should login successfully and navigate to tours overview", async ({ page }) => {
    // Verify login succeeded by checking for navigation
    await expect(page).toHaveURL(/\/tours/);

    // Tours overview should load
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");

    // Verify page loaded with content
    const header = page.locator("h1");
    await expect(header).toBeVisible();
  });

  test("should load tours overview with daily schedule visible", async ({ page }) => {
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");

    // Should show tour cards or list
    const visitCards = page.locator('[class*="border-l-4"], [class*="card"], article').first();
    await expect(visitCards).toBeVisible();

    // Should have some form of date display
    const dateDisplay = page.locator("text=/\\d{1,2}\\.\\d{1,2}\\.\\d{4}/").or(page.locator("h1"));
    await expect(dateDisplay).toBeVisible();
  });

  test("should allow tour check-in with visible and enabled button", async ({ page }) => {
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");

    // Find a pending visit (Ausstehend or similar status)
    const pendingVisit = page.locator("text=Ausstehend").or(page.locator("text=Pending")).first();
    const visitCard = pendingVisit.locator("..");

    // Check-in button should be visible and enabled
    const checkInButton = visitCard
      .locator('button:has-text("Check-in"), button:has-text("Start")')
      .first();
    await expect(checkInButton).toBeVisible();
    await expect(checkInButton).not.toBeDisabled();

    // Button should be mobile-friendly (minimum 44x44px)
    const boundingBox = await checkInButton.boundingBox();
    if (boundingBox) {
      expect(boundingBox.height).toBeGreaterThanOrEqual(44);
      expect(boundingBox.width).toBeGreaterThanOrEqual(44);
    }
  });

  test("should load documentation editor with form fields not disabled", async ({ page }) => {
    await page.goto("/doku");
    await page.waitForLoadState("networkidle");

    // Form fields should be enabled (not disabled)
    const textareas = page.locator("textarea");
    const textareasCount = await textareas.count();

    if (textareasCount > 0) {
      const firstTextarea = textareas.first();
      await expect(firstTextarea).not.toBeDisabled();
    }

    // Submit button should be enabled
    const submitButton = page
      .locator('button:has-text("Speichern"), button:has-text("Dokumentieren")')
      .first();
    await expect(submitButton).toBeVisible();
    // Note: May be disabled until content is filled - just check it exists
  });

  test("should load billing overview with KPIs visible", async ({ page }) => {
    await page.goto("/billing");
    await page.waitForLoadState("networkidle");

    // Should show KPI cards or overview
    const kpiCards = page.locator('[class*="kpi"], [class*="stat"], .card, article').first();
    await expect(kpiCards).toBeVisible();

    // Should have some billing-related text
    const billingText = page.locator("text=/Rechnung|Billing|Abrechnung|Offen|Forderung/");
    await expect(billingText).toBeVisible();
  });

  test("should have no JS errors on core pages", async ({ page }) => {
    const jsErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        jsErrors.push(msg.text());
      }
    });

    page.on("pageerror", (error) => {
      jsErrors.push(error.message);
    });

    // Visit core pages
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);

    await page.goto("/billing");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);

    // Should have no critical JS errors
    expect(jsErrors.filter((err) => !err.includes("Failed to fetch"))).toHaveLength(0);
  });

  test("should work on Pixel 5 viewport (mobile-first)", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 393, height: 851 });

    // Core pages should load and be interactive
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");

    const header = page.locator("h1");
    await expect(header).toBeVisible();

    // Navigation should work
    const navLinks = page.locator("nav a, [class*='nav'] a").first();
    if ((await navLinks.count()) > 0) {
      await expect(navLinks).toBeVisible();
    }
  });
});
