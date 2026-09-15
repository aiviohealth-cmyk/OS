import { defineConfig, devices } from "@playwright/test";

// Allow overriding base URL for nightly runs against staging
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

// GRAAAAAA-14732: global-setup.ts already sends X-E2E-Secret on its own
// programmatic login fetch, but e2e/auth-smoke.spec.ts does a second, real
// UI login (fill + click) that overrides storageState and never carried the
// header — same gap as GRAAAAAA-14670 for the visual-diff specs.
// extraHTTPHeaders covers every browser-originated request, UI logins included.
const e2eSecret = process.env["E2E_RATE_LIMIT_SECRET"];

export default defineConfig({
  testDir: ".",
  testMatch: ["src/e2e/**/*.{spec,e2e}.ts", "e2e/**/*.{spec,e2e}.ts", "tests/**/*.{spec,e2e}.ts"],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "html",
  globalSetup: require.resolve("./src/e2e/global-setup"),
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // Capture console errors so smoke tests can assert on them
    video: "off",
    extraHTTPHeaders: e2eSecret ? { "X-E2E-Secret": e2eSecret } : undefined,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], storageState: "./.playwright/.auth/state.json" },
    },
    {
      name: "Mobile Chrome",
      use: { ...devices["Pixel 5"], storageState: "./.playwright/.auth/state.json" },
    },
  ],
  // webServer only used when running against localhost (not staging)
  webServer: baseURL.includes("localhost")
    ? {
        command: "pnpm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          // Minimal stubs so Next.js starts in CI without a real backend
          NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
        },
      }
    : undefined,
});
