import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("auth-smoke: Login gf@aivio.test → authenticated route", async ({ page, request }) => {
  const email = process.env.TEST_EMAIL ?? "gf@aivio.test";
  const password = process.env.TEST_PASSWORD ?? "AivioDemo2026!";
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://staging.orai.care";

  try {
    const probe = await request.get(`${baseURL}/login`, { timeout: 10_000 });
    if (!probe.ok()) {
      test.skip(true, `INFRA: staging /login returned ${probe.status()}`);
      return;
    }
  } catch (e) {
    test.skip(true, `INFRA: staging.orai.care not reachable — ${e}`);
    return;
  }

  await page.goto("/login");
  await expect(page.locator("#identifier, input[type='email']").first()).toBeVisible({
    timeout: 10_000,
  });

  await page.fill("#identifier", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"], button:has-text("Anmelden")');

  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15_000 });

  expect(page.url()).not.toContain("/login");
  expect(page.url()).toMatch(/\/(klienten|tours|dashboard|home|kalender)/);
});
