import { defineConfig, devices } from "@playwright/test";

// Allow overriding base URL — defaults to localhost dev server.
// For staging VRT runs: PLAYWRIGHT_BASE_URL=https://staging.orai.care
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

// Visual Regression config — intentionally separate from playwright.config.ts.
// Key differences: no globalSetup (login page is public), single Desktop Chrome
// project (consistent viewport for pixel-level diffs), workers=1 for determinism.
export default defineConfig({
  testDir: "./tests/visual",
  snapshotDir: "./tests/visual/snapshots",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "html",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: baseURL.includes("localhost")
    ? {
        // In CI: build and start production server (no HMR websockets).
        // Must use `node .next/standalone/server.js` — next.config.js uses output:'standalone'
        // so `next start` is rejected. Standalone server defaults to port 3000.
        command: process.env.CI
          ? "pnpm run build && node .next/standalone/server.js"
          : "pnpm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: !process.env.CI,
        timeout: process.env.CI ? 300_000 : 120_000,
        env: {
          NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
        },
      }
    : undefined,
});
