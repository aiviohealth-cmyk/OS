import { chromium } from "@playwright/test";

const STAGING_URL = "https://staging.orai.care";
const EMAIL = "sabine.mueller@sonnenschein.pflege";
const PASSWORD = "Demo2026!";

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await context.newPage();

console.log("Navigating to login...");
await page.goto(`${STAGING_URL}/login`, { waitUntil: "networkidle", timeout: 30000 });

console.log("Logging in...");
await page.fill('input[type="email"], input[name="email"]', EMAIL);
await page.fill('input[type="password"], input[name="password"]', PASSWORD);
await page.click('button[type="submit"]');

console.log("Waiting for post-login redirect...");
await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
console.log("Logged in, current URL:", page.url());

await page.waitForTimeout(2000);

// Screenshot 1: Collapsed sidebar (initial state, no hover)
console.log("Screenshot 1: Collapsed sidebar...");
await page.screenshot({ path: "/tmp/sidebar-collapsed-7775.png" });
console.log("Saved: /tmp/sidebar-collapsed-7775.png");

// Get sidebar dimensions
const sidebar = await page.$("aside");
if (sidebar) {
  const box = await sidebar.boundingBox();
  console.log("Sidebar collapsed width:", box?.width, "height:", box?.height);
}

// Screenshot 2: Expanded sidebar (hover)
console.log("Hovering over sidebar to expand...");
await page.hover("aside");
await page.waitForTimeout(500);
await page.screenshot({ path: "/tmp/sidebar-expanded-7775.png" });
console.log("Saved: /tmp/sidebar-expanded-7775.png");

if (sidebar) {
  const box = await sidebar.boundingBox();
  console.log("Sidebar expanded width:", box?.width, "height:", box?.height);
}

await browser.close();
console.log("Done.");
