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
    // GRAAAAAA-9487/9496: button uses background-image gradient (backdrop-filter removed in 9496,
    // shimmer added in 9487). Check backgroundImage instead of backgroundColor.
    const bgImage = await btn.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(bgImage, "Anmelden button must have a gradient background").not.toBe("none");
  });

  test("logo wordmark is visible", async ({ page }) => {
    await expect(page.locator('img[alt="Orai care"]')).toBeVisible();
  });
});
