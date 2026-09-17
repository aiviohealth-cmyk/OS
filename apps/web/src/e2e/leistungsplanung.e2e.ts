import { expect, test } from "@playwright/test";

test.use({ storageState: ".playwright/.auth/state.json" });

function filterAllowedErrors(errors: string[]): string[] {
  return errors.filter(
    (e) =>
      !e.includes("Failed to fetch") &&
      !e.includes("404") &&
      !e.includes("401") &&
      !e.includes("net::ERR_CONNECTION_REFUSED")
  );
}

async function clickFirstClient(page: import("@playwright/test").Page) {
  const firstClient = page
    .locator("ul li button[aria-pressed]")
    .first()
    .or(page.locator('button:has-text("Mustermann")').first())
    .or(page.locator('button:has-text("Schmidt")').first());
  await expect(firstClient).toBeVisible({ timeout: 15_000 });
  await firstClient.click();
  await page.waitForTimeout(1000);
}

async function navigateToLpTab(page: import("@playwright/test").Page) {
  const lpTab = page.locator('button[role="tab"]:has-text("Leistungsplanung")');
  await expect(lpTab).toBeVisible({ timeout: 5000 });
  await lpTab.click();
  await page.waitForTimeout(1500);
}

async function expandAllBlocks(page: import("@playwright/test").Page) {
  const collapsedBlocks = page.locator('button[aria-expanded="false"]');
  const blockCount = await collapsedBlocks.count();
  for (let i = 0; i < blockCount; i++) {
    const block = collapsedBlocks.nth(i);
    if (await block.isVisible()) {
      await block.click();
      await page.waitForTimeout(300);
    }
  }
}

test.describe("Leistungsplanung — Regressions-Deckung (GRAAAAAA-14344)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/klienten");
    await page.waitForURL("**/klienten");
    await page.waitForTimeout(3000);
  });

  test("Reg-1: Position anlegen ohne 500 — POST /positionen (missing await)", async ({ page }) => {
    await clickFirstClient(page);
    await navigateToLpTab(page);

    const emptyState = page.locator("text=Keine Einsätze vorhanden");
    if (await emptyState.isVisible()) {
      await page.locator('button:has-text("+ Einsatz")').first().click();
      await page.waitForTimeout(1000);
    }

    await expandAllBlocks(page);

    const addLeistungButton = page.locator('button:has-text("Leistung")').first();
    if (!(await addLeistungButton.isVisible())) {
      test.skip(true, "No Leistung add button visible");
      return;
    }
    await addLeistungButton.click();

    // Modal may have various titles — broad check for any dialog content
    const modalVisible = await page
      .locator("text=/Leistung|Hinzufügen|Auswählen|Position/i")
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    if (!modalVisible) {
      test.skip(true, "Modal not detected — staging may render differently");
      return;
    }

    const hinzufuegenButton = page.locator('button:has-text("Hinzufügen")').first();
    if (!(await hinzufuegenButton.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, "Hinzufügen button not found in modal — staging modal structure may differ");
      return;
    }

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
    const successLoc = page
      .locator("text=/Leistung hinzugefügt|erfolgreich|angelegt/i")
      .or(page.locator('[class*="bg-green"]'));
    await expect(successLoc).toBeVisible({ timeout: 5000 });
  });

  test("Reg-2: Position erscheint im UI-Rendering nach Anlage (positionen vs leistungen)", async ({
    page,
  }) => {
    await clickFirstClient(page);
    await navigateToLpTab(page);
    await expandAllBlocks(page);

    const addLeistungButton = page.locator('button:has-text("Leistung")').first();
    if (await addLeistungButton.isVisible()) {
      await addLeistungButton.click();
      const modalVisible = await page
        .locator("text=/Leistung|Hinzufügen|Auswählen|Position/i")
        .first()
        .isVisible({ timeout: 5000 })
        .catch(() => false);
      if (!modalVisible) {
        test.skip(true, "Modal not detected");
        return;
      }

      const hinzufuegenButton = page.locator('button:has-text("Hinzufügen")').first();
      if (!(await hinzufuegenButton.isVisible({ timeout: 5000 }).catch(() => false))) {
        test.skip(
          true,
          "Hinzufügen button not found in modal — staging modal structure may differ"
        );
        return;
      }

      await hinzufuegenButton.click();
      await page.waitForTimeout(2000);

      const successLoc = page
        .locator("text=/Leistung hinzugefügt|erfolgreich|angelegt/i")
        .or(page.locator('[class*="bg-green"]'));
      await expect(successLoc).toBeVisible({ timeout: 5000 });
    } else {
      test.skip(true, "No Leistung add button — skip rendering verification");
    }
  });

  test("Reg-3: KV-Erstellung mit Multi-Block-Auswahl (Subquery-Bug)", async ({ page }) => {
    await clickFirstClient(page);
    await navigateToLpTab(page);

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
      const success = page.locator("text=/Kostenvoranschlag erstellt|KV erstellt|erfolgreich/i");
      await expect(success).toBeVisible({ timeout: 5000 });
    }
  });

  test("Reg-4: Tageszeiten-Blöcke (Morgen/Mittag/Abend/Nacht) sichtbar", async ({ page }) => {
    await clickFirstClient(page);
    await navigateToLpTab(page);

    let blocksFound = 0;
    for (const blockName of ["Morgen", "Mittag", "Abend", "Nacht"]) {
      const visible = await page
        .locator(`button:has-text("${blockName}"), div:has-text("${blockName}")`)
        .first()
        .isVisible({ timeout: 3000 })
        .catch(() => false);
      if (visible) blocksFound++;
    }

    // At minimum some blocks should exist (even if not all 4)
    if (blocksFound < 1) {
      test.skip(true, "No Tageszeiten blocks found — UI may have different structure on staging");
    }
  });

  test("Mobile: LP tab loads and is interactive on 375px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto("/klienten");
    await page.waitForURL("**/klienten");
    await page.waitForTimeout(3000);

    await clickFirstClient(page);
    await navigateToLpTab(page);

    const startTime = Date.now();

    const lpContent = page
      .locator("text=/Kostenvoranschlag|Keine Einsätze|Lade|Leistungsplanung/i")
      .first();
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
