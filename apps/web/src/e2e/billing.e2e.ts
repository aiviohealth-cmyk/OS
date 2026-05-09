// @ts-nocheck
import { test, expect } from "@playwright/test";

// E2E test suite for Billing module
// Covers full user journeys: Service Recording → Period Close → Plausibility → DTA Export

test.describe("Billing Module E2E", () => {
  test.beforeEach(async ({ page }) => {
    // Setup: login and navigate to billing dashboard
    await page.goto("/login");
    await page.fill("input[name=email]", "test@pflegedienst.de");
    await page.fill("input[name=password]", "test-password");
    await page.click("button:has-text('Anmelden')");
    await page.waitForNavigation();

    // Navigate to billing overview
    await page.goto("/billing");
  });

  test("should record service and confirm", async ({ page }) => {
    // Click to open service recording modal
    await page.click("button:has-text('Leistung erfassen')");
    await expect(page.locator("text=Leistung erfassen")).toBeVisible();

    // Select LK01
    await page.click("button:has-text('LK01')");
    expect(page.locator("button:has-text('LK01')")).toHaveClass(/bg-blue-500/);

    // Set date to today
    const today = new Date().toISOString().split("T")[0];
    await page.locator("input[type=date]").fill(today);

    // Set quantity to 1
    await page.locator("input[type=number]").fill("1");

    // Submit form (should go to confirmation screen)
    await page.click("button:has-text('Erfassen')");

    // Verify confirmation screen appears
    await expect(page.locator("text=Leistung bestätigen")).toBeVisible();
    await expect(page.locator("text=LK01")).toBeVisible();

    // Confirm with biometric (mock)
    await page.click("button:has-text('Bestätigen')");

    // Verify success and form reset
    await expect(page.locator("text=Leistung erfassen")).toBeVisible();
    await expect(page.locator("button:has-text('LK01')")).not.toHaveClass(
      /bg-blue-500/,
    );
  });

  test("should display billing overview with status indicators", async ({
    page,
  }) => {
    // Verify KPI cards are displayed
    await expect(page.locator("text=Offene Forderungen")).toBeVisible();
    await expect(page.locator("text=Fehlerquote")).toBeVisible();
    await expect(page.locator("text=Ausstehende Kassen")).toBeVisible();

    // Verify claim list with status badges
    const claimRow = page.locator("[class*=border-gray-200]").first();
    await expect(claimRow).toBeVisible();

    // Status badge should be visible
    const statusBadge = claimRow.locator("[class*=rounded]:has-text('✅')");
    await expect(statusBadge).toBeVisible();
  });

  test("should navigate between months", async ({ page }) => {
    const currentMonth = new Date().toLocaleString("de-DE", {
      month: "long",
      year: "numeric",
    });

    // Verify current month is displayed
    await expect(page.locator(`text=${currentMonth}`)).toBeVisible();

    // Click next month button
    await page.click("button:has-text('>')");

    // Month should change
    const nextDate = new Date();
    nextDate.setMonth(nextDate.getMonth() + 1);
    const nextMonth = nextDate.toLocaleString("de-DE", {
      month: "long",
      year: "numeric",
    });

    await expect(page.locator(`text=${nextMonth}`)).toBeVisible();

    // Go back to current
    await page.click("button:has-text('<')");
    await expect(page.locator(`text=${currentMonth}`)).toBeVisible();
  });

  test("should review and resolve plausibility errors", async ({ page }) => {
    // Click on a claim with errors
    const claimWithError = page
      .locator("text=⚠ Fehler prüfen")
      .locator("..")
      .first();
    await claimWithError.click();

    // Should open plausibility cockpit
    await expect(page.locator("text=Plausibilitätsprüfung")).toBeVisible();

    // Verify error is shown
    const errorMessage = page.locator("text=Double day").first();
    await expect(errorMessage).toBeVisible();

    // Expand error to see override option
    await errorMessage.click();

    // Should show override reason field
    await expect(page.locator("textarea")).toBeVisible();

    // Fill reason and submit
    await page.locator("textarea").fill("Ärztliche Anordnung");
    await page.click("button:has-text('Übersteuern')");

    // Error should be marked as resolved
    await expect(page.locator("text=Gelöst")).toBeVisible();
  });

  test("should export DTA files per kostenträger", async ({ page }) => {
    // Navigate to DTA export
    await page.click("button:has-text('DTA Export')");

    // Should show kostenträger list
    await expect(page.locator("text=AOK Nordwest")).toBeVisible();
    await expect(page.locator("text=DAK-Gesundheit")).toBeVisible();

    // Click validate for first kostenträger
    const firstKostentraeger = page.locator("text=AOK Nordwest").locator("..");
    await firstKostentraeger.locator("button:has-text('Validieren')").click();

    // Status should change to validated
    await expect(
      firstKostentraeger.locator("button:has-text('Exportieren')"),
    ).toBeVisible();

    // Click export
    await firstKostentraeger.locator("button:has-text('Exportieren')").click();

    // Should show download button
    await expect(
      firstKostentraeger.locator("button:has-text('Herunterladen')"),
    ).toBeVisible();

    // Download button should be accessible
    const downloadButton = firstKostentraeger.locator(
      "button:has-text('Herunterladen')",
    );
    await expect(downloadButton).toBeEnabled();
  });

  test("should complete full billing cycle", async ({ page }) => {
    // 1. Record service
    await page.click("button:has-text('Leistung erfassen')");
    await page.click("button:has-text('LK01')");
    await page.click("button:has-text('Erfassen')");
    await page.click("button:has-text('Bestätigen')");

    // 2. Close period
    await page.click("button:has-text('Periode abschließen')");
    await expect(page.locator("text=Periode geschlossen")).toBeVisible();

    // 3. Check for errors (should show plausibility if any)
    const errorCount = page.locator("[class*=text-red]").first();
    const hasErrors = await errorCount.isVisible();

    if (hasErrors) {
      // 4. Resolve errors
      await page.click("button:has-text('Fehlerkontrolle')");
      const errorField = page.locator("textarea").first();
      await errorField.fill("Test override");
      await page.click("button:has-text('Übersteuern')");
    }

    // 5. Export DTA
    await page.click("button:has-text('DTA Export')");
    await page.click("button:has-text('Validieren')");
    await page.click("button:has-text('Exportieren')");

    // Final state: all kostenträger should be exported
    await expect(page.locator("text=Alle DTA-Dateien erstellt")).toBeVisible();
  });

  test("should handle validation errors gracefully", async ({ page }) => {
    // Try to create record without LK selection
    await page.click("button:has-text('Leistung erfassen')");
    const erfassenButton = page.locator("button:has-text('Erfassen')");

    // Button should be disabled
    await expect(erfassenButton).toBeDisabled();

    // Select LK
    await page.click("button:has-text('LK01')");
    await expect(erfassenButton).not.toBeDisabled();
  });

  test("should show error messages on API failure", async ({ page }) => {
    // Mock API failure
    await page.route("**/v1/billing/service-records", (route) =>
      route.abort("failed"),
    );

    // Try to record service
    await page.click("button:has-text('Leistung erfassen')");
    await page.click("button:has-text('LK01')");
    await page.click("button:has-text('Erfassen')");

    // Should show error message
    await expect(page.locator("[class*=bg-red]")).toBeVisible();
  });

  test("should support mobile touch interactions", async ({ browser }) => {
    // Use mobile viewport
    const mobileContext = await browser.newContext({
      viewport: { width: 375, height: 667 },
    });
    const page = await mobileContext.newPage();
    await page.goto("/billing");

    // Buttons should be large enough (≥44px)
    const lkButton = page.locator("button:has-text('LK01')");
    const size = await lkButton.boundingBox();
    expect(size?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(size?.width ?? 0).toBeGreaterThanOrEqual(44);

    // Should be tappable without zooming
    await lkButton.tap();
    await expect(lkButton).toHaveClass(/bg-blue-500/);

    await mobileContext.close();
  });
});
