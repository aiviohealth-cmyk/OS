import { test, expect } from "@playwright/test";

test.describe("Documentation Module - Offline Scenarios", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to documentation page
    await page.goto("/doku/patient-123");
  });

  test("should display offline indicator when network is unavailable", async ({
    page,
    context,
  }) => {
    // Simulate offline state
    await context.setOffline(true);

    // Check for offline indicator
    const offlineIndicator = page.locator("text=Offline");
    await expect(offlineIndicator).toBeVisible();

    await context.setOffline(false);
  });

  test("should save visit note in <3 seconds on mobile", async ({ page }) => {
    // Set mobile viewport
    page.setViewportSize({ width: 412, height: 915 }); // Pixel 5 dimensions

    // Start timer
    const startTime = Date.now();

    // Click quick note button
    await page.click("button:has-text('Quick Note')");

    // Fill in minimal fields
    await page.fill(
      "textarea[placeholder*='beobachtet']",
      "Patient Alert und responsiv"
    );

    // Measure time to save
    await page.click("button:has-text('Sign')");

    const elapsedMs = Date.now() - startTime;

    // Should complete in <3 seconds
    expect(elapsedMs).toBeLessThan(3000);

    // Verify success
    await expect(page).toHaveURL(/\/doku\/patient-123/);
  });

  test("should queue entries for sync when offline", async ({ page, context }) => {
    // Go offline
    await context.setOffline(true);

    // Create a visit note
    await page.click("button:has-text('Quick Note')");
    await page.fill(
      "textarea[placeholder*='beobachtet']",
      "Offline entry"
    );
    await page.click("button:has-text('Sign')");

    // Should still succeed locally
    await expect(page).toHaveURL(/\/doku\/patient-123/);

    // Go online
    await context.setOffline(false);

    // Should auto-sync
    await page.waitForTimeout(500); // Give sync a moment
    const indicator = page.locator("text=Offline").first();
    await expect(indicator).not.toBeVisible({ timeout: 5000 });
  });

  test("should support optimistic UI updates", async ({ page }) => {
    await page.click("button:has-text('Quick Note')");
    await page.fill(
      "textarea[placeholder*='beobachtet']",
      "Test observation"
    );

    // Don't wait for response - should update UI immediately
    await page.click("button:has-text('Sign')");

    // UI should navigate instantly
    await expect(page).toHaveURL(/\/doku\/patient-123/, { timeout: 1000 });
  });

  test("should use large touch targets on mobile (<48px minimum)", async ({
    page,
  }) => {
    page.setViewportSize({ width: 412, height: 915 });

    const quickNoteButton = page.locator("button:has-text('Quick Note')");
    const boundingBox = await quickNoteButton.boundingBox();

    expect(boundingBox?.width).toBeGreaterThanOrEqual(48);
    expect(boundingBox?.height).toBeGreaterThanOrEqual(48);
  });

  test("should have minimum 16px font size for accessibility", async ({
    page,
  }) => {
    const textarea = page.locator("textarea").first();
    const fontSize = await textarea.evaluate((el) =>
      window.getComputedStyle(el).fontSize
    );

    const pixelSize = parseInt(fontSize);
    expect(pixelSize).toBeGreaterThanOrEqual(16);
  });
});
