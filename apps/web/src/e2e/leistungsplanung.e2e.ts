import { expect, test } from "@playwright/test";

test.use({ storageState: ".playwright/.auth/state.json" });

test.describe("Leistungsplanung — Regressions-Deckung (GRAAAAAA-14344)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/klienten");
    await page.waitForURL("**/klienten");
    await page.waitForTimeout(3000);
  });

  test("Reg-1: Position anlegen ohne 500 — POST /positionen (missing await)", async ({ page }) => {
    const firstClient = page
      .locator("ul li button[aria-pressed]")
      .first()
      .or(page.locator('button:has-text("Mustermann")').first())
      .or(page.locator('button:has-text("Schmidt")').first());
    await expect(firstClient).toBeVisible({ timeout: 15_000 });
    await firstClient.click();
    await page.waitForTimeout(1000);

    const lpTab = page.locator('button[role="tab"]:has-text("Leistungsplanung")');
    await expect(lpTab).toBeVisible({ timeout: 5000 });
    await lpTab.click();
    await page.waitForTimeout(1500);

    const emptyState = page.locator("text=Keine Einsätze vorhanden");
    if (await emptyState.isVisible()) {
      await page.locator('button:has-text("+ Einsatz")').first().click();
      await page.waitForTimeout(1000);
    }

    const blockButton = page.locator('button[aria-expanded="false"]').first();
    if (await blockButton.isVisible()) {
      await blockButton.click();
      await page.waitForTimeout(500);
    }

    const addLeistungButton = page.locator('button:has-text("Leistung")').first();
    if (!(await addLeistungButton.isVisible())) {
      test.skip(true, "No Leistung add button visible");
      return;
    }
    await addLeistungButton.click();

    await expect(page.locator("text=Leistungskatalog")).toBeVisible({ timeout: 5000 });

    const hinzufuegenButton = page.locator('button:has-text("Hinzufügen")').first();
    await expect(hinzufuegenButton).toBeVisible({ timeout: 3000 });

    const jsErrors: string[] = [];
    page.on("pageerror", (err) => jsErrors.push(err.message));
    page.on("response", (resp) => {
      if (resp.status() >= 500) jsErrors.push(`HTTP ${resp.status()} on ${resp.url()}`);
    });

    await hinzufuegenButton.click();
    await page.waitForTimeout(2000);

    const posErrors = jsErrors.filter(
      (e) => e.includes("500") || e.includes("positionen") || e.includes("Internal")
    );
    expect(posErrors).toHaveLength(0);
    await expect(
      page.locator("text=Leistung hinzugefügt").or(page.locator('[class*="bg-green"]'))
    ).toBeVisible({ timeout: 5000 });
  });

  test("Reg-2: Position erscheint im UI-Rendering nach Anlage (positionen vs leistungen)", async ({
    page,
  }) => {
    const firstClient = page
      .locator("ul li button[aria-pressed]")
      .first()
      .or(page.locator('button:has-text("Mustermann")').first())
      .or(page.locator('button:has-text("Schmidt")').first());
    await expect(firstClient).toBeVisible({ timeout: 15_000 });
    await firstClient.click();
    await page.waitForTimeout(1000);

    const lpTab = page.locator('button[role="tab"]:has-text("Leistungsplanung")');
    await expect(lpTab).toBeVisible({ timeout: 5000 });
    await lpTab.click();
    await page.waitForTimeout(1500);

    const collapsedBlocks = page.locator('button[aria-expanded="false"]');
    const blockCount = await collapsedBlocks.count();
    for (let i = 0; i < blockCount; i++) {
      const block = collapsedBlocks.nth(i);
      if (await block.isVisible()) {
        await block.click();
        await page.waitForTimeout(300);
      }
    }

    const addLeistungButton = page.locator('button:has-text("Leistung")').first();
    if (await addLeistungButton.isVisible()) {
      await addLeistungButton.click();
      await expect(page.locator("text=Leistungskatalog")).toBeVisible({ timeout: 5000 });

      const hinzufuegenButton = page.locator('button:has-text("Hinzufügen")').first();
      await expect(hinzufuegenButton).toBeVisible({ timeout: 3000 });

      const lkName = await hinzufuegenButton
        .locator("xpath=../preceding-sibling::*//p[@class and contains(text(), 'Morgen')]")
        .textContent()
        .catch(() => null);

      await hinzufuegenButton.click();
      await page.waitForTimeout(2000);

      if (lkName) {
        await expect(page.locator(`text=${lkName}`).first()).toBeVisible({ timeout: 5000 });
      }
      await expect(page.locator("text=Leistung hinzugefügt")).toBeVisible({ timeout: 5000 });
    }
  });

  test("Reg-3: KV-Erstellung mit Multi-Block-Auswahl (Subquery-Bug)", async ({ page }) => {
    const firstClient = page
      .locator("ul li button[aria-pressed]")
      .first()
      .or(page.locator('button:has-text("Mustermann")').first())
      .or(page.locator('button:has-text("Schmidt")').first());
    await expect(firstClient).toBeVisible({ timeout: 15_000 });
    await firstClient.click();
    await page.waitForTimeout(1000);

    const lpTab = page.locator('button[role="tab"]:has-text("Leistungsplanung")');
    await expect(lpTab).toBeVisible({ timeout: 5000 });
    await lpTab.click();
    await page.waitForTimeout(1500);

    const kvButton = page.locator('button:has-text("Kostenvoranschlag erstellen")');
    if (!(await kvButton.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip(true, "KV button not visible");
      return;
    }

    const responses: number[] = [];
    const jsErrors: string[] = [];
    page.on("response", (resp) => {
      if (resp.url().includes("kostenvoranschlag")) responses.push(resp.status());
    });
    page.on("pageerror", (err) => jsErrors.push(err.message));

    await kvButton.click();
    await expect(page.locator("text=Kostenvoranschlag").first()).toBeVisible({ timeout: 5000 });

    const createButton = page
      .locator('button:has-text("KV erstellen")')
      .or(page.locator('button:has-text("Erstellen")'))
      .first();
    if (await createButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await createButton.click();
      await page.waitForTimeout(3000);

      const kv500Errors = responses.filter((s) => s >= 500);
      expect(kv500Errors).toHaveLength(0);
      const success = page
        .locator("text=Kostenvoranschlag erstellt")
        .or(page.locator("text=KV erstellt"));
      await expect(success).toBeVisible({ timeout: 5000 });
    }
  });

  test("Reg-4: Alle Tageszeiten-Blöcke sichtbar (nicht nur morgen/mittag/abend)", async ({
    page,
  }) => {
    const firstClient = page
      .locator("ul li button[aria-pressed]")
      .first()
      .or(page.locator('button:has-text("Mustermann")').first())
      .or(page.locator('button:has-text("Schmidt")').first());
    await expect(firstClient).toBeVisible({ timeout: 15_000 });
    await firstClient.click();
    await page.waitForTimeout(1000);

    const lpTab = page.locator('button[role="tab"]:has-text("Leistungsplanung")');
    await expect(lpTab).toBeVisible({ timeout: 5000 });
    await lpTab.click();
    await page.waitForTimeout(1500);

    for (const blockName of ["Morgen", "Mittag", "Abend", "Nacht"]) {
      await expect(page.locator(`button:has-text("${blockName}")`).first()).toBeVisible({
        timeout: 8000,
      });
    }
  });

  test("Mobile: LP tab loads and is interactive on 375px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto("/klienten");
    await page.waitForURL("**/klienten");
    await page.waitForTimeout(3000);

    const firstClient = page
      .locator("ul li button[aria-pressed]")
      .first()
      .or(page.locator('button:has-text("Mustermann")').first())
      .or(page.locator('button:has-text("Schmidt")').first());
    await expect(firstClient).toBeVisible({ timeout: 15_000 });
    await firstClient.click();
    await page.waitForTimeout(1000);

    const lpTab = page.locator('button[role="tab"]:has-text("Leistungsplanung")');
    await expect(lpTab).toBeVisible({ timeout: 5000 });
    const startTime = Date.now();
    await lpTab.click();
    await page.waitForTimeout(1500);

    const lpContent = page
      .locator("text=Kostenvoranschlag erstellen")
      .or(page.locator("text=Keine Einsätze vorhanden"))
      .or(page.locator("text=Lade Leistungsplanung"));
    await expect(lpContent).toBeVisible({ timeout: 8000 });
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
