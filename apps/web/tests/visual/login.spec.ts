import { expect, test } from "@playwright/test";

test.describe("Visual Regression — /login", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
  });

  test("login page visual baseline", async ({ page }) => {
    await expect(page).toHaveScreenshot("login-baseline.png", {
      maxDiffPixelRatio: 0.02,
    });
  });

  test("Anmelden button is visible and styled", async ({ page }) => {
    const btn = page.locator('button[type="submit"]');
    await expect(btn).toBeVisible();
    // Button uses solid brand-ink style (GRAAAAAA-9439 — glassy backdrop-filter removed)
    const bg = await btn.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg, "Anmelden button must have a non-transparent background").not.toBe(
      "rgba(0, 0, 0, 0)"
    );
  });

  test("logo wordmark is visible", async ({ page }) => {
    await expect(page.locator('img[alt="Orai care"]')).toBeVisible();
  });
});
