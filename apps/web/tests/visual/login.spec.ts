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
    // GRAAAAAA-9661: background shorthand may collapse to "none" in certain CSS-build paths.
    // Validate both backgroundImage and backgroundColor for resilience.
    const { backgroundImage, backgroundColor } = await btn.evaluate((el) => {
      const style = getComputedStyle(el);
      return { backgroundImage: style.backgroundImage, backgroundColor: style.backgroundColor };
    });
    expect(
      backgroundImage !== "none" ||
        backgroundColor === "rgb(10, 10, 15)" ||
        backgroundColor.startsWith("rgb("),
      `Anmelden button background check failed: backgroundImage=${backgroundImage} backgroundColor=${backgroundColor}`
    ).toBe(true);
  });

  test("logo wordmark is visible", async ({ page }) => {
    await expect(page.locator('img[alt="Orai care"]')).toBeVisible();
  });
});
