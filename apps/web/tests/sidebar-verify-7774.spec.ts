import { test, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const SCREENSHOT_DIR = path.join(__dirname, "sidebar-7774-screenshots");

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test("Sidebar: collapsed (64px) on page load", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  const sidebar = page.locator("aside");
  await expect(sidebar).toBeVisible({ timeout: 10000 });

  const box = await sidebar.boundingBox();
  console.log("Sidebar width on load:", box?.width);

  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "1-sidebar-collapsed.png"),
    fullPage: false,
    clip: { x: 0, y: 0, width: 320, height: 768 },
  });

  expect(box?.width).toBeLessThanOrEqual(70); // 64px collapsed + borders
});

test("Sidebar: expanded (240px) on hover", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  const sidebar = page.locator("aside");
  await expect(sidebar).toBeVisible({ timeout: 10000 });
  await sidebar.hover();
  await page.waitForTimeout(500); // transition duration

  const box = await sidebar.boundingBox();
  console.log("Sidebar width on hover:", box?.width);

  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "2-sidebar-expanded.png"),
    fullPage: false,
    clip: { x: 0, y: 0, width: 320, height: 768 },
  });

  expect(box?.width).toBeGreaterThanOrEqual(230);
});

test("Sidebar: collapse after mouse leave", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  const sidebar = page.locator("aside");
  await expect(sidebar).toBeVisible({ timeout: 10000 });
  await sidebar.hover();
  await page.waitForTimeout(500);
  await page.mouse.move(600, 400); // move away from sidebar
  await page.waitForTimeout(500);

  const box = await sidebar.boundingBox();
  console.log("Sidebar width after mouse leave:", box?.width);

  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "3-sidebar-after-hover.png"),
    fullPage: false,
    clip: { x: 0, y: 0, width: 320, height: 768 },
  });

  expect(box?.width).toBeLessThanOrEqual(70);
});

test("Header: Orai logo visible in TopBar", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "4-header-logo.png"),
    fullPage: false,
    clip: { x: 0, y: 0, width: 900, height: 80 },
  });

  // Logo should be in TopBar (header)
  const logo = page.locator("header img[alt='Orai care']").first();
  await expect(logo).toBeVisible({ timeout: 10000 });
});
