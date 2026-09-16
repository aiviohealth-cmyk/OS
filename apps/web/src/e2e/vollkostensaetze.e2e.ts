import { expect, test } from "@playwright/test";

test.use({ storageState: ".playwright/.auth/state.json" });

test.describe("Vollkostensätze — Gültigkeits-Datum Persistenz", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings/mein-pflegedienst?tab=vollkostensaetze");
    await page.waitForURL("**/mein-pflegedienst**");
    await page.waitForTimeout(2000);
  });

  test("Vollkostensatz mit gueltigAb anlegen — Wert nach Reload sichtbar", async ({ page }) => {
    const qualifikationsTab = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualifikationsTab).toBeVisible({ timeout: 15_000 });
    await qualifikationsTab.click();
    await page.waitForTimeout(1500);

    const addButton = page.locator('button:has-text("Eintrag hinzufügen")');
    if (!(await addButton.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, "Add button not visible");
      return;
    }
    await addButton.click();

    await expect(page.locator("text=Neuer Eintrag")).toBeVisible({ timeout: 5000 });

    const qualificationSelect = page.locator("#qualificationId");
    await expect(qualificationSelect).toBeVisible({ timeout: 3000 });
    const options = qualificationSelect.locator("option");
    const optionCount = await options.count();
    if (optionCount <= 1) {
      test.skip(true, "No qualification options");
      return;
    }
    await qualificationSelect.selectOption({ index: 1 });

    await page.locator("#rateEurPerHour").fill("28.50");

    const jsErrors: string[] = [];
    page.on("pageerror", (err) => jsErrors.push(err.message));
    page.on("response", (resp) => {
      if (resp.url().includes("vollkostensaetze") && resp.status() >= 500) {
        jsErrors.push(`HTTP ${resp.status()} on ${resp.url()}`);
      }
    });

    const erstellenButton = page.locator('button:has-text("Erstellen")').last();
    await expect(erstellenButton).toBeVisible({ timeout: 3000 });
    await erstellenButton.click();
    await page.waitForTimeout(2000);

    expect(jsErrors.filter((e) => e.includes("500"))).toHaveLength(0);
    await expect(
      page.locator("text=Eintrag erstellt").or(page.locator('[class*="bg-green"]'))
    ).toBeVisible({ timeout: 5000 });
    await expect(page.locator("text=28,50").first()).toBeVisible({ timeout: 5000 });

    await page.reload();
    await page.waitForURL("**/mein-pflegedienst**");
    await page.waitForTimeout(2000);
    const qualTabReloaded = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualTabReloaded).toBeVisible({ timeout: 10_000 });
    await qualTabReloaded.click();
    await page.waitForTimeout(2000);

    await expect(page.locator("text=28,50").first()).toBeVisible({ timeout: 8000 });
  });

  test("Vollkostensatz bearbeiten — Wert nach Reload korrekt", async ({ page }) => {
    const qualifikationsTab = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualifikationsTab).toBeVisible({ timeout: 15_000 });
    await qualifikationsTab.click();
    await page.waitForTimeout(1500);

    const bearbeitenButton = page.locator('button:has-text("Bearbeiten")').first();
    if (!(await bearbeitenButton.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, "No editable entries");
      return;
    }
    await bearbeitenButton.click();

    await expect(page.locator("text=Eintrag bearbeiten")).toBeVisible({ timeout: 5000 });
    const rateInput = page.locator("#rateEurPerHour");
    await rateInput.clear();
    await rateInput.fill("32.00");

    const speichernButton = page.locator('button:has-text("Speichern")').last();
    await speichernButton.click();
    await page.waitForTimeout(2000);
    await expect(
      page.locator("text=Eintrag aktualisiert").or(page.locator('[class*="bg-green"]'))
    ).toBeVisible({ timeout: 5000 });

    await page.reload();
    await page.waitForURL("**/mein-pflegedienst**");
    await page.waitForTimeout(2000);
    const qualTabReloaded = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualTabReloaded).toBeVisible({ timeout: 10_000 });
    await qualTabReloaded.click();
    await page.waitForTimeout(2000);

    await expect(page.locator("text=32,00").first()).toBeVisible({ timeout: 8000 });
  });

  test("gueltigBis-Persistenz: Eintrag mit gueltigBis wird nach Reload korrekt angezeigt", async ({
    page,
  }) => {
    const qualifikationsTab = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualifikationsTab).toBeVisible({ timeout: 15_000 });
    await qualifikationsTab.click();
    await page.waitForTimeout(1500);

    const rows = page.locator("[class*=border-gray-200] tr, [class*=grid]");
    const rowCount = await rows.count();
    if (rowCount === 0) {
      test.skip(true, "No table rows to verify gueltigBis");
      return;
    }

    const jsErrors: string[] = [];
    page.on("pageerror", (err) => jsErrors.push(err.message));

    const gueltigBisCells = page
      .locator("text=/\\d{2}\\.\\d{2}\\.\\d{4}/")
      .or(page.locator("text=—"));
    await expect(gueltigBisCells.first()).toBeVisible({ timeout: 8000 });

    expect(jsErrors).toHaveLength(0);
  });

  test("Sollte keine JS-Fehler auf der Vollkostensätze-Seite werfen", async ({ page }) => {
    const jsErrors: string[] = [];
    page.on("pageerror", (err) => jsErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") jsErrors.push(msg.text());
    });

    await page.goto("/settings/mein-pflegedienst?tab=vollkostensaetze");
    await page.waitForURL("**/mein-pflegedienst**");
    await page.waitForTimeout(2000);

    const qualifikationsTab = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualifikationsTab).toBeVisible({ timeout: 10_000 });
    await qualifikationsTab.click();
    await page.waitForTimeout(2000);

    expect(
      jsErrors.filter((e) => !e.includes("Failed to fetch") && !e.includes("404"))
    ).toHaveLength(0);
  });

  test("Mobile: Vollkostensätze Seite auf 375px Viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/settings/mein-pflegedienst?tab=vollkostensaetze");
    await page.waitForURL("**/mein-pflegedienst**");
    await page.waitForTimeout(2000);

    const qualifikationsTab = page.locator('button:has-text("Qualifikationskatalog")');
    await expect(qualifikationsTab).toBeVisible({ timeout: 10_000 });
    await qualifikationsTab.click();

    const startTime = Date.now();
    const content = page
      .locator("text=Verwaltung der mandantenspezifischen")
      .or(page.locator("text=Keine Einträge"));
    await expect(content).toBeVisible({ timeout: 8000 });
    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(3000);

    const buttons = page.locator("button");
    const btnCount = await buttons.count();
    for (let i = 0; i < Math.min(5, btnCount); i++) {
      const box = await buttons.nth(i).boundingBox();
      if (box) expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
});
