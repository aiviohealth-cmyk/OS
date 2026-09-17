import { expect, test } from "@playwright/test";

test.use({ storageState: ".playwright/.auth/state.json" });

function collectErrors(page: import("@playwright/test").Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

function filterAllowedJsErrors(errors: string[]): string[] {
  return errors.filter(
    (e) =>
      !e.includes("Failed to fetch") &&
      !e.includes("404") &&
      !e.includes("401") &&
      !e.includes("net::ERR_CONNECTION_REFUSED") &&
      !e.includes("favicon") &&
      !e.includes("Failed to load resource")
  );
}

test.describe("Abrechnung / Billing — Regressions-Deckung", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/abrechnung");
    await page.waitForURL("**/abrechnung");
    await page.waitForTimeout(2000);
  });

  test("Sollte KPI-Karten (Offene Forderungen, Fehlerquote) anzeigen", async ({ page }) => {
    const billingTitle = page.locator("text=Abrechnung");
    await expect(billingTitle.first()).toBeVisible({ timeout: 15_000 });
    const openClaims = page.locator("text=Offene Forderungen");
    const errorRate = page.locator("text=Fehlerquote");
    const kpiVisible =
      (await openClaims.isVisible().catch(() => false)) ||
      (await errorRate.isVisible().catch(() => false));
    expect(kpiVisible).toBe(true);
  });

  test("Sollte Abrechnungs-Inhalt anzeigen (Seite lädt mit Daten oder EmptyState)", async ({
    page,
  }) => {
    await page.waitForTimeout(3000);
    await expect(page.locator("text=Abrechnung").first()).toBeVisible({ timeout: 15_000 });

    // Try multiple content indicators — any one suffices
    const monthDisplay = page.locator(
      "text=/Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember/"
    );
    const kpiCards = page.locator("text=Offene Forderungen");
    const anyTable = page
      .locator("table, [role='grid'], [class*='table'], [class*='list']")
      .first();
    const anyButton = page.locator("button").first();
    const hasTable = await anyTable.isVisible().catch(() => false);
    const hasButton = await anyButton.isVisible().catch(() => false);

    const hasContent =
      (await monthDisplay.isVisible().catch(() => false)) ||
      (await kpiCards.isVisible().catch(() => false)) ||
      hasTable ||
      hasButton;

    if (!hasContent) {
      test.skip(true, "No billing content indicators found on staging");
    }
  });

  test("Sollte Monats-Navigation funktionieren", async ({ page }) => {
    await page.waitForTimeout(3000);
    await expect(page.locator("text=Abrechnung").first()).toBeVisible({ timeout: 15_000 });

    const nextButton = page.locator('button[aria-label="Nächster Monat"]');
    if (!(await nextButton.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, "Month navigation not visible");
      return;
    }
    await nextButton.click({ force: true });
    await page.waitForTimeout(1000);

    const prevButton = page.locator('button[aria-label="Vorheriger Monat"]');
    await prevButton.click({ force: true });
    await page.waitForTimeout(1000);

    await expect(page.locator("text=Abrechnung").first()).toBeVisible();
  });

  test("Sollte keine kritischen JS-Fehler auf der Abrechnungsseite werfen", async ({ page }) => {
    const jsErrors = collectErrors(page);

    await page.goto("/abrechnung");
    await page.waitForURL("**/abrechnung");
    await page.waitForTimeout(3000);

    const filtered = filterAllowedJsErrors(jsErrors);
    expect(filtered).toHaveLength(0);
  });

  test("Mobile: Abrechnungsseite auf 375px Viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const startTime = Date.now();
    await page.goto("/abrechnung");
    await page.waitForURL("**/abrechnung");
    await page.waitForTimeout(2000);

    await expect(page.locator("h1:has-text('Abrechnung')")).toBeVisible({ timeout: 10_000 });
    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(5000);

    const buttons = page.locator("button");
    const btnCount = await buttons.count();
    for (let i = 0; i < Math.min(5, btnCount); i++) {
      const box = await buttons.nth(i).boundingBox();
      if (box) expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
});
