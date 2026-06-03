import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Playwright global setup: logs into staging via API and saves auth storageState.
 *
 * Saves .playwright/.auth/state.json — add that path to storageState in any
 * test/config that needs an authenticated browser context:
 *
 *   test.use({ storageState: ".playwright/.auth/state.json" });
 *
 * or in playwright.config.ts:
 *   globalSetup: require.resolve("./src/e2e/global-setup"),
 *   use: { storageState: ".playwright/.auth/state.json" }
 *
 * Environment variables (all optional, fall back to staging demo credentials):
 *   PLAYWRIGHT_BASE_URL  — defaults to https://staging.aivio.health
 *   TEST_EMAIL           — defaults to gf@aivio.test
 *   TEST_PASSWORD        — defaults to AivioDemo2026!
 *   NEXT_PUBLIC_API_URL  — only needed when PLAYWRIGHT_BASE_URL is localhost
 */
export default async function globalSetup() {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://staging.aivio.health";
  const email = process.env.TEST_EMAIL ?? "gf@aivio.test";
  const password = process.env.TEST_PASSWORD ?? "AivioDemo2026!";

  // For local dev the API runs on a separate port; on staging it's the same host.
  const apiBase = baseURL.includes("localhost")
    ? (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000")
    : baseURL;

  const res = await fetch(`${apiBase}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Staging auth setup failed — login returned ${res.status}: ${body}`);
  }

  const { accessToken, refreshToken, user } = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
    user: Record<string, unknown>;
  };

  const authDir = path.join(process.cwd(), ".playwright", ".auth");
  fs.mkdirSync(authDir, { recursive: true });
  const authStatePath = path.join(authDir, "state.json");

  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();

  // Navigate first so localStorage operations are scoped to the correct origin.
  await page.goto("/login");

  // Set the auth-token cookie — Next.js Edge middleware checks this cookie
  // (it cannot read localStorage in Edge Runtime).
  const hostname = new URL(baseURL).hostname;
  await context.addCookies([
    {
      name: "auth-token",
      value: accessToken,
      domain: hostname,
      path: "/",
      expires: Math.floor(Date.now() / 1000) + 900,
      sameSite: "Lax",
    },
  ]);

  // Populate localStorage — client-side auth hooks read these keys.
  await page.evaluate(
    ({ token, refresh, userData }) => {
      localStorage.setItem("auth-token", token);
      localStorage.setItem("refresh-token", refresh);
      localStorage.setItem("auth-user", JSON.stringify(userData));
    },
    { token: accessToken, refresh: refreshToken, userData: user }
  );

  await context.storageState({ path: authStatePath });
  await browser.close();

  console.log(`[global-setup] Auth state saved to ${authStatePath}`);
  console.log(`[global-setup] Logged in as ${email} (role: ${user.role})`);
}
