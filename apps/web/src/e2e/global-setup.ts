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
 *   PLAYWRIGHT_BASE_URL  — defaults to https://staging.orai.care
 *   TEST_EMAIL           — defaults to gf@aivio.test
 *   TEST_PASSWORD        — defaults to AivioDemo2026!
 *   NEXT_PUBLIC_API_URL  — only needed when PLAYWRIGHT_BASE_URL is localhost
 */
export default async function globalSetup() {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://staging.orai.care";
  const email = process.env.TEST_EMAIL ?? "gf@aivio.test";
  const password = process.env.TEST_PASSWORD ?? "AivioDemo2026!";

  // For local dev the API runs on a separate port; on staging it's the same host.
  const apiBase = baseURL.includes("localhost")
    ? (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000")
    : baseURL;

  let accessToken!: string;
  let refreshToken!: string;
  let user!: Record<string, unknown>;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const e2eSecret = process.env["E2E_RATE_LIMIT_SECRET"];
      if (e2eSecret) headers["X-E2E-Secret"] = e2eSecret;

      const res = await fetch(`${apiBase}/api/v1/auth/login`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const body = await res.text();
        lastError = new Error(`Staging auth setup failed — login returned ${res.status}: ${body}`);
        if (res.status === 429 || res.status >= 500) {
          // Honor Retry-After header or parse seconds from body ("retry in N seconds")
          let retryAfterMs = Math.min(1000 * 2 ** attempt, 30000);
          const retryAfterHeader = res.headers.get("retry-after");
          if (retryAfterHeader) {
            retryAfterMs = Number.parseInt(retryAfterHeader, 10) * 1000 + 2000;
          } else {
            const bodyMatch = body.match(/retry in (\d+) second/i);
            if (bodyMatch?.[1]) retryAfterMs = Number.parseInt(bodyMatch[1], 10) * 1000 + 2000;
          }
          console.log(
            `[global-setup] Retryable status ${res.status}, attempt ${attempt + 1}/5 — waiting ${retryAfterMs}ms`
          );
          await new Promise((r) => setTimeout(r, retryAfterMs));
          continue;
        }
        throw lastError;
      }

      const data = (await res.json()) as {
        accessToken: string;
        refreshToken: string;
        user: Record<string, unknown>;
      };
      accessToken = data.accessToken;
      refreshToken = data.refreshToken;
      user = data.user;
      break;
    } catch (err) {
      if (
        (err instanceof TypeError && err.message.includes("fetch")) ||
        (err instanceof Error &&
          (err.message.includes("ECONNREFUSED") || err.message.includes("ETIMEDOUT")))
      ) {
        lastError = err as Error;
        const connBackoffMs = Math.min(1000 * 2 ** attempt, 30000);
        console.log(
          `[global-setup] Connection error, attempt ${attempt + 1}/5: ${(err as Error).message} — waiting ${connBackoffMs}ms`
        );
        await new Promise((r) => setTimeout(r, connBackoffMs));
        continue;
      }
      throw err;
    }
  }

  if (!accessToken || !user) {
    throw lastError ?? new Error("Staging auth setup failed after maximum retries");
  }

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
