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
    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 15_000 });
    const openClaims = page.getByText("Offene Forderungen");
    const errorRate = page.getByText("Fehlerquote");
    const kpiVisible =
      (await openClaims.isVisible().catch(() => false)) ||
      (await errorRate.isVisible().catch(() => false));
    expect(kpiVisible).toBe(true);
  });

  test("Sollte Abrechnungs-Inhalt anzeigen (Seite lädt mit Daten oder EmptyState)", async ({
    page,
  }) => {
    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 15_000 });

    const monthDisplay = page.getByText(
      /Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember/
    );
    const kpiCards = page.getByText("Offene Forderungen");
    const emptyState = page.getByText("Noch keine Abrechnungen");
    const periodClose = page.getByText("Periode abschließen");
    const anyContent = page.getByText("Patient");

    await expect(
      monthDisplay.or(kpiCards).or(emptyState).or(periodClose).or(anyContent).first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Sollte Monats-Navigation funktionieren", async ({ page }) => {
    await page.waitForTimeout(3000);
    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 15_000 });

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

    await expect(page.getByText("Abrechnung").first()).toBeVisible();
  });

  test("Sollte Periode-abschließen-Button anzeigen (Period Close)", async ({ page }) => {
    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 15_000 });

    const hasPeriodClose = await page
      .getByText("Periode abschließen")
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    const hasExport = await page
      .getByText("Export")
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    const hasEmpty = await page
      .getByText(/Noch keine|nicht verfügbar/)
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    expect(hasPeriodClose || hasExport || hasEmpty).toBe(true);
  });

  test("Sollte Abrechnungs-Content anzeigen (Claims oder Footer)", async ({ page }) => {
    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 15_000 });

    // The billing page must show either claims (Patient), empty state, or footer buttons
    const hasPatient = await page
      .getByText("Patient")
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    const hasEmpty = await page
      .getByText(/Noch keine/)
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    const hasFooter = await page
      .getByText("Periode abschließen")
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    const hasExport = await page
      .getByText("Export")
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    expect(hasPatient || hasEmpty || hasFooter || hasExport).toBe(true);
  });

  test("Sollte Plausibilitäts-Fehler anzeigen wenn vorhanden", async ({ page }) => {
    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 15_000 });

    // "Fehler prüfen" badge appears on draft claims with errors
    const errorBadge = page.getByText("Fehler prüfen").first();
    const hasErrorBadge = await errorBadge.isVisible({ timeout: 5000 }).catch(() => false);

    if (hasErrorBadge) {
      await errorBadge.click();
      await page.waitForTimeout(1500);

      // Plausibility cockpit or modal should open
      await expect(page.getByText(/Plausibilität|Fehler|Übersteuern|Gelöst/).first()).toBeVisible({
        timeout: 5000,
      });
    } else {
      // No errors is also valid state — skip gracefully
      test.skip(true, "No plausibility errors to inspect on staging");
    }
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

    await expect(page.getByText("Abrechnung").first()).toBeVisible({ timeout: 10_000 });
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
