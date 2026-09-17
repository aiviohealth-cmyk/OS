import { expect, test, type Page } from "@playwright/test";

const TEST_USER = {
  email: (process.env.VRT_TEST_EMAIL ?? "gf@aivio.test") as string,
  password: (process.env.VRT_TEST_PASSWORD ?? "AivioDemo2026!") as string,
};

const LOGIN_TIMEOUT = 60_000;
const PAGE_TIMEOUT = 15_000;

async function login(page: Page) {
  await page.goto("/login");
  // Login form is inside Suspense boundary — wait for hydration, not just load event.
  // The identifier input is type="text" with autocomplete="email" (not type="email").
  await page.waitForSelector("input#identifier", { timeout: LOGIN_TIMEOUT });
  await page.fill("input#identifier", TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(
    /\/(klienten|mandanten|settings|dashboard|mitarbeitende|tours|dienstplanung|abrechnung|kv|leistungsnachweise|vertraege|fahrtenbuch|fuhrpark|reporting|planning|aufgaben|mdk-vorbereitung|standorte|verwaltung|profil|patients|docs|einstellungen)/,
    {
      timeout: LOGIN_TIMEOUT,
    }
  );
  await page.waitForLoadState("load");
}

async function navigateAfterLogin(page: Page, path: string) {
  await login(page);
  await page.goto(path);
  await page.waitForLoadState("load");
}

const AUTHENTICATED_SCREENS = [
  { name: "klienten", path: "/klienten" },
  { name: "mandanten", path: "/mandanten" },
  { name: "mein-pflegedienst", path: "/settings/mein-pflegedienst" },
  { name: "planning", path: "/planning" },
  { name: "tours", path: "/tours" },
  { name: "dienstplanung", path: "/dienstplanung" },
  { name: "leistungsnachweise", path: "/leistungsnachweise" },
  { name: "dashboard", path: "/dashboard" },
  { name: "mitarbeitende", path: "/mitarbeitende" },
  { name: "abrechnung", path: "/abrechnung" },
  { name: "kv", path: "/kv" },
  { name: "vertraege", path: "/vertraege" },
  { name: "fahrtenbuch", path: "/fahrtenbuch" },
  { name: "fuhrpark", path: "/fuhrpark" },
  { name: "reporting", path: "/reporting" },
  { name: "aufgaben", path: "/aufgaben" },
  { name: "mdk-vorbereitung", path: "/mdk-vorbereitung" },
  { name: "standorte", path: "/standorte" },
  { name: "verwaltung", path: "/verwaltung" },
  { name: "profil", path: "/profil" },
  { name: "patients", path: "/patients" },
  { name: "docs", path: "/docs" },
  { name: "einstellungen", path: "/einstellungen" },
];

for (const route of AUTHENTICATED_SCREENS) {
  test.describe(`Visual Regression — ${route.path}`, () => {
    test(`${route.name} page visual baseline`, async ({ page }) => {
      await navigateAfterLogin(page, route.path);
      await expect(page).toHaveScreenshot(`${route.name}-baseline.png`, {
        maxDiffPixelRatio: 0.02,
        timeout: PAGE_TIMEOUT,
      });
    });
  });
}

test.describe("Visual Regression — Sidebar", () => {
  test("sidebar visual baseline", async ({ page }) => {
    await navigateAfterLogin(page, "/klienten");
    const sidebar = page.locator("aside").first();
    await expect(sidebar).toBeVisible();
    // 8% tolerance: sidebar runs against live staging — minor content changes
    // (badge counts, client list) are expected. Goal is catching structural/color regressions.
    await expect(sidebar).toHaveScreenshot("sidebar-baseline.png", {
      maxDiffPixelRatio: 0.08,
    });
  });

  test("sidebar navigation items", async ({ page }) => {
    await navigateAfterLogin(page, "/klienten");
    const navItems = page.locator("aside nav a");
    await expect(navItems.first()).toBeVisible();
    // Sidebar starts collapsed — label is in aria-label, not textContent.
    const firstNavLabel = await navItems.first().getAttribute("aria-label");
    expect(firstNavLabel).toBeTruthy();
  });
});

test.describe("Visual Regression — Header + UserDropdown", () => {
  test("header visual baseline", async ({ page }) => {
    await navigateAfterLogin(page, "/klienten");
    // TopBar.tsx renders two <header> elements: first is md:hidden (mobile),
    // second is hidden md:flex (desktop). At 1280px the second is visible.
    const header = page.locator("header").nth(1);
    await expect(header).toBeVisible();
    // 5% tolerance: header includes user name/avatar from live staging.
    await expect(header).toHaveScreenshot("header-baseline.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("user dropdown opens correctly", async ({ page }) => {
    await navigateAfterLogin(page, "/klienten");
    const userButton = page.locator('button[aria-label*="Profil-Menü"]');
    await expect(userButton).toBeVisible();
    await userButton.click();

    const dropdown = page.locator('[role="menu"]').first();
    await expect(dropdown).toBeVisible();
    await expect(page).toHaveScreenshot("header-user-dropdown-baseline.png", {
      maxDiffPixelRatio: 0.02,
    });
  });
});
