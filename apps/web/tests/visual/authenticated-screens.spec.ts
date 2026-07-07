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
  await page.waitForSelector('input#identifier', { timeout: LOGIN_TIMEOUT });
  await page.fill('input#identifier', TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(klienten|mandanten|mein-pflegedienst|dashboard)/, {
    timeout: LOGIN_TIMEOUT,
  });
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
  { name: "mein-pflegedienst", path: "/mein-pflegedienst" },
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
    await expect(sidebar).toHaveScreenshot("sidebar-baseline.png", {
      maxDiffPixelRatio: 0.02,
    });
  });

  test("sidebar navigation items", async ({ page }) => {
    await navigateAfterLogin(page, "/klienten");
    const navItems = page.locator("aside nav a");
    await expect(navItems.first()).toBeVisible();
    const firstNavItem = await navItems.first().textContent();
    expect(firstNavItem).toBeTruthy();
  });
});

test.describe("Visual Regression — Header + UserDropdown", () => {
  test("header visual baseline", async ({ page }) => {
    await navigateAfterLogin(page, "/klienten");
    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    await expect(header).toHaveScreenshot("header-baseline.png", {
      maxDiffPixelRatio: 0.02,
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
