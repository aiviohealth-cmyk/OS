import { expect, test, type Page } from "@playwright/test";

const TEST_USER = {
  email: (process.env.VRT_TEST_EMAIL ?? "gf@aivio.test") as string,
  password: (process.env.VRT_TEST_PASSWORD ?? "Test1234!") as string,
};

async function login(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("load");
  await page.fill('input[type="email"]', TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(klienten|mandanten|mein-pflegedienst|dashboard)/);
  await page.waitForLoadState("networkidle");
}

const AUTHENTICATED_SCREENS = [
  { name: "klienten", path: "/klienten" },
  { name: "mandanten", path: "/mandanten" },
  { name: "mein-pflegedienst", path: "/mein-pflegedienst" },
];

for (const route of AUTHENTICATED_SCREENS) {
  test.describe(`Visual Regression — ${route.path}`, () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
      await page.goto(route.path);
      await page.waitForLoadState("load");
      await page.waitForLoadState("networkidle");
    });

    test(`${route.name} page visual baseline`, async ({ page }) => {
      await expect(page).toHaveScreenshot(`${route.name}-baseline.png`, {
        maxDiffPixelRatio: 0.02,
      });
    });
  });
}

test.describe("Visual Regression — Sidebar", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.goto("/klienten");
    await page.waitForLoadState("load");
    await page.waitForLoadState("networkidle");
  });

  test("sidebar visual baseline", async ({ page }) => {
    const sidebar = page.locator("aside").first();
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toHaveScreenshot("sidebar-baseline.png", {
      maxDiffPixelRatio: 0.02,
    });
  });

  test("sidebar navigation items", async ({ page }) => {
    const navItems = page.locator("aside nav a");
    await expect(navItems.first()).toBeVisible();
    const firstNavItem = await navItems.first().textContent();
    expect(firstNavItem).toBeTruthy();
  });
});

test.describe("Visual Regression — Header + UserDropdown", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.goto("/klienten");
    await page.waitForLoadState("load");
    await page.waitForLoadState("networkidle");
  });

  test("header visual baseline", async ({ page }) => {
    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    await expect(header).toHaveScreenshot("header-baseline.png", {
      maxDiffPixelRatio: 0.02,
    });
  });

  test("user dropdown opens correctly", async ({ page }) => {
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
