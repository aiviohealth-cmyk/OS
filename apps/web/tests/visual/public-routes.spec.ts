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
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveScreenshot(`${route.name}-baseline.png`, {
        maxDiffPixelRatio: 0.02,
      });
    });
  });
}
