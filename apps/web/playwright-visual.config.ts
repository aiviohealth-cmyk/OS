import { defineConfig, devices } from "@playwright/test";

// Allow overriding base URL — defaults to localhost dev server.
// For staging VRT runs: PLAYWRIGHT_BASE_URL=https://staging.orai.care
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

// GRAAAAAA-14732: the login()/setupPage() helpers in tests/visual/*.spec.ts do a
// real browser UI login (fill + click), so the X-E2E-Secret bypass added for
// GRAAAAAA-14670 never reached those requests — it was only wired into the
// Node-side fetch in src/e2e/global-setup.ts, which this config doesn't use.
// extraHTTPHeaders attaches it to every request the browser makes (login POST
// included), so the whole suite is exempt from the shared staging rate
// limiter, same as intended by the original exemption.
const e2eSecret = process.env["E2E_RATE_LIMIT_SECRET"];

// Visual Regression config — intentionally separate from playwright.config.ts.
// Key differences: no globalSetup (login page is public), single Desktop Chrome
// project (consistent viewport for pixel-level diffs), workers=1 for determinism.
export default defineConfig({
  testDir: "./tests/visual",
  snapshotDir: "./tests/visual/snapshots",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  // 2 retries in CI for intermittent staging cold-start login slowness.
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  timeout: 90_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "html",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    extraHTTPHeaders: e2eSecret ? { "X-E2E-Secret": e2eSecret } : undefined,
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
        command: "pnpm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: {
          NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
        },
      }
    : undefined,
});
