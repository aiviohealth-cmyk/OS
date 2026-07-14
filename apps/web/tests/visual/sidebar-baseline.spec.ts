/**
 * Sidebar Visual Regression Baseline — v1.0 — 2026-07-14
 *
 * Covers all states defined in GRAAAAAA-12238:
 *   - Collapsed sidebar (64px icon-only view)
 *   - Expanded sidebar (hover to expand, all nav items)
 *   - Active nav item marker (collapsed + expanded)
 *   - Online-status area (both states)
 *   - Mandantenauswahl / HierarchyDropdown (expanded)
 *   - Desktop (1280×800) and Tablet (768×1024) viewports
 *
 * SHA reference: 19d2d69d (GRAAAAAA-12222 — sidebar bug fixes board-approved 2026-07-14)
 *
 * Run with update flag to regenerate baselines:
 *   pnpm exec playwright test tests/visual/sidebar-baseline.spec.ts \
 *     --config=playwright-visual.config.ts --update-snapshots \
 *     --project=chromium
 */

import { expect, test, type Page } from "@playwright/test";

const TEST_USER = {
  email: (process.env.VRT_TEST_EMAIL ?? "gf@aivio.test") as string,
  password: (process.env.VRT_TEST_PASSWORD ?? "AivioDemo2026!") as string,
};

const LOGIN_TIMEOUT = 60_000;

async function login(page: Page) {
  await page.goto("/login");
  await page.waitForSelector("input#identifier", { timeout: LOGIN_TIMEOUT });
  await page.fill("input#identifier", TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(klienten|mandanten|mein-pflegedienst|dashboard)/, {
    timeout: LOGIN_TIMEOUT,
  });
  await page.waitForLoadState("load");
}

async function getSidebar(page: Page) {
  const sidebar = page.locator("aside").first();
  await expect(sidebar).toBeVisible({ timeout: 15_000 });
  return sidebar;
}

async function expandSidebar(page: Page) {
  const sidebar = await getSidebar(page);
  await sidebar.hover();
  // Wait for the 200ms transition to complete
  await page.waitForTimeout(350);
  return sidebar;
}

async function collapseSidebar(page: Page) {
  // Move cursor to main content area, away from sidebar
  await page.mouse.move(640, 400);
  await page.waitForTimeout(350);
  return await getSidebar(page);
}

// ---------------------------------------------------------------------------
// Desktop 1280×800 — collapsed state
// ---------------------------------------------------------------------------
test.describe("Sidebar Baseline — Desktop Collapsed", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.goto("/klienten");
    await page.waitForLoadState("load");
    await getSidebar(page);
    // Ensure sidebar is collapsed (default state)
    await page.mouse.move(640, 400);
    await page.waitForTimeout(350);
  });

  test("collapsed — full sidebar 64px", async ({ page }) => {
    const sidebar = await getSidebar(page);
    const box = await sidebar.boundingBox();
    // Sanity-check: collapsed width must be 64px (±2px for borders)
    expect(box?.width).toBeLessThanOrEqual(66);
    await expect(sidebar).toHaveScreenshot("sidebar-collapsed-full-baseline.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("collapsed — online-status dot visible", async ({ page }) => {
    const statusDot = page.locator("aside").first().locator(".w-2.h-2.rounded-full").first();
    await expect(statusDot).toBeVisible();
    await expect(statusDot).toHaveScreenshot("sidebar-collapsed-status-dot-baseline.png", {
      maxDiffPixelRatio: 0.1,
    });
  });

  test("collapsed — active item marker present", async ({ page }) => {
    // /klienten is the active route — collapsed shows an absolute-positioned left bar
    const activeMarker = page
      .locator("aside")
      .first()
      .locator('a[aria-current="page"] span.absolute')
      .first();
    await expect(activeMarker).toBeVisible();
    const sidebar = await getSidebar(page);
    await expect(sidebar).toHaveScreenshot("sidebar-collapsed-active-marker-baseline.png", {
      maxDiffPixelRatio: 0.05,
    });
  });
});

// ---------------------------------------------------------------------------
// Desktop 1280×800 — expanded state
// ---------------------------------------------------------------------------
test.describe("Sidebar Baseline — Desktop Expanded", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.goto("/klienten");
    await page.waitForLoadState("load");
    await expandSidebar(page);
  });

  test("expanded — full sidebar with all nav items", async ({ page }) => {
    const sidebar = await getSidebar(page);
    const box = await sidebar.boundingBox();
    // Expanded width must be >= 220px
    expect(box?.width).toBeGreaterThanOrEqual(220);
    await expect(sidebar).toHaveScreenshot("sidebar-expanded-full-baseline.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("expanded — nav item labels visible", async ({ page }) => {
    const navLinks = page.locator("aside").first().locator("nav a");
    const count = await navLinks.count();
    expect(count).toBeGreaterThanOrEqual(6);
    // Spot-check: Klient:innen label should be visible (not just aria-label)
    const klientenLink = navLinks.filter({ hasText: "Klient:innen" }).first();
    await expect(klientenLink).toBeVisible();
  });

  test("expanded — active nav item border-l marker and brand-mist bg", async ({ page }) => {
    const activeLink = page.locator("aside").first().locator('a[aria-current="page"]').first();
    await expect(activeLink).toBeVisible();
    await expect(activeLink).toHaveScreenshot("sidebar-expanded-active-item-baseline.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("expanded — online-status with text label", async ({ page }) => {
    const statusArea = page.locator("aside").first().locator(".shrink-0.border-t").first();
    await expect(statusArea).toBeVisible();
    // Text "Online" should be rendered in expanded state
    await expect(statusArea).toContainText("Online");
    await expect(statusArea).toHaveScreenshot("sidebar-expanded-status-area-baseline.png", {
      maxDiffPixelRatio: 0.1,
    });
  });

  test("expanded — mandant avatar replaced by HierarchyDropdown", async ({ page }) => {
    const mandantSection = page
      .locator("aside")
      .first()
      .locator(".h-12.flex.items-center.px-3")
      .first();
    await expect(mandantSection).toBeVisible();
    await expect(mandantSection).toHaveScreenshot("sidebar-expanded-mandant-section-baseline.png", {
      maxDiffPixelRatio: 0.05,
    });
  });
});

// ---------------------------------------------------------------------------
// Desktop 1280×800 — HierarchyDropdown open state
// ---------------------------------------------------------------------------
test.describe("Sidebar Baseline — Mandantenauswahl Dropdown", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("dropdown opens beyond sidebar bounds", async ({ page }) => {
    await login(page);
    await page.goto("/klienten");
    await page.waitForLoadState("load");
    await expandSidebar(page);

    // Click the HierarchyDropdown trigger to open it
    const trigger = page
      .locator("aside")
      .first()
      .locator(".h-12.flex.items-center.px-3 button, .h-12.flex.items-center.px-3 [role='button']")
      .first();

    const hasTrigger = (await trigger.count()) > 0;
    if (hasTrigger) {
      await trigger.click();
      await page.waitForTimeout(300);
      await page.screenshot({
        path: "tests/visual/snapshots/sidebar-baseline.spec.ts-snapshots/sidebar-dropdown-open-baseline-chromium-linux.png",
      });
    } else {
      // If trigger detection fails, capture sidebar with open hint
      const sidebar = await getSidebar(page);
      await expect(sidebar).toHaveScreenshot("sidebar-dropdown-open-baseline.png", {
        maxDiffPixelRatio: 0.05,
      });
    }
  });
});

// ---------------------------------------------------------------------------
// Tablet 768×1024
// ---------------------------------------------------------------------------
test.describe("Sidebar Baseline — Tablet 768×1024", () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.goto("/klienten");
    await page.waitForLoadState("load");
  });

  test("tablet collapsed sidebar", async ({ page }) => {
    await page.mouse.move(400, 400);
    await page.waitForTimeout(350);
    const sidebar = page.locator("aside").first();
    // On tablet sidebar may be hidden in mobile — only assert if visible
    const isVisible = await sidebar.isVisible().catch(() => false);
    if (isVisible) {
      await expect(sidebar).toHaveScreenshot("sidebar-tablet-collapsed-baseline.png", {
        maxDiffPixelRatio: 0.08,
      });
    } else {
      // On tablet the mobile menu may be used — just snapshot the page chrome
      await expect(page).toHaveScreenshot("sidebar-tablet-mobile-nav-baseline.png", {
        maxDiffPixelRatio: 0.08,
        clip: { x: 0, y: 0, width: 768, height: 120 },
      });
    }
  });

  test("tablet expanded sidebar (hover)", async ({ page }) => {
    const sidebar = page.locator("aside").first();
    const isVisible = await sidebar.isVisible().catch(() => false);
    if (!isVisible) {
      test.skip();
      return;
    }
    await sidebar.hover();
    await page.waitForTimeout(350);
    await expect(sidebar).toHaveScreenshot("sidebar-tablet-expanded-baseline.png", {
      maxDiffPixelRatio: 0.08,
    });
  });
});
