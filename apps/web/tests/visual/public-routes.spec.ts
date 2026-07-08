import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = [
  { name: "signup", path: "/signup" },
  { name: "reset-password", path: "/reset-password" },
  { name: "invite", path: "/invite" },
];

for (const route of PUBLIC_ROUTES) {
  test.describe(`Visual Regression — ${route.path}`, () => {
    test(`${route.name} page visual baseline`, async ({ page }) => {
      await page.goto(route.path);
      // "load" (not "networkidle") — API calls made by React on mount keep the network
      // active indefinitely, but they don't affect the DOM/CSS layout we're testing.
      await page.waitForLoadState("load");
      await expect(page).toHaveScreenshot(`${route.name}-baseline.png`, {
        maxDiffPixelRatio: 0.04,
      });
    });
  });
}
