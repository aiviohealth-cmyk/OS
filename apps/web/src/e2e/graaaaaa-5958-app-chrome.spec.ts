import { test, expect } from "@playwright/test";

/**
 * GRAAAAAA-5958 — App Chrome Fix visual verification
 * Captures screenshots of all 6 fixes for issue evidence.
 */

async function gotoAndWait(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("domcontentloaded");
  await page.locator("aside").waitFor({ state: "visible", timeout: 20000 });
}

test.describe("App Chrome — GRAAAAAA-5958 visual evidence", () => {
  test("Fix-1/2/3/4: desktop layout — logo in sidebar, wide search, profile in header", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoAndWait(page, "/dashboard");

    await page.screenshot({
      path: "src/e2e/screenshots/5958-01-desktop-full.png",
      fullPage: false,
    });
  });

  test("Fix-5/6: profile dropdown with density + dark-mode toggles", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoAndWait(page, "/dashboard");

    // Open profile dropdown
    const profileBtn = page.getByRole("button", { name: "Profil-Menü öffnen" });
    if (await profileBtn.isVisible()) {
      await profileBtn.click();
      await page.waitForTimeout(400);
    }

    await page.screenshot({
      path: "src/e2e/screenshots/5958-02-profile-dropdown.png",
      fullPage: false,
    });
  });

  test("Mobile: logo in mobile topbar center (unchanged)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    await page.waitForLoadState("domcontentloaded");
    await page.waitForTimeout(3000);

    await page.screenshot({
      path: "src/e2e/screenshots/5958-03-mobile.png",
      fullPage: false,
    });
  });
});
