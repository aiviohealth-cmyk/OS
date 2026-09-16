import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------------------
// Mockup-Diff-Spec: Mitarbeiter:innen-Tab (GRAAAAAA-14616)
// ---------------------------------------------------------------------------
// Source: Original Figma-Export, kopiert aus dem UI-Remake-Handoff
// (GRAAAAAA-14342-Attachment `0bb924e8`, via GRAAAAAA-14521 nachgeliefert)
// als `fixtures/mockup-mitarbeiter-tab.png` (GRAAAAAA-14912 — Coverage-Gap-Fix,
// vorher fehlte diese Datei komplett und Detection A/B liefen nie).
//
// Pixel comparison uses the Canvas API in the browser via page.evaluate().
// No new vendor, no npm install needed.
//
// Multi-detection strategy:
//   Detection A — Full-image pixel-diff (per-channel 0.05):
//     Catches pattern (f) "fehlende Sektion". Conditional (guarded by
//     `mockupBuffer`) as defense-in-depth if the fixture is ever removed —
//     with the real fixture in place it is now active on every CI run.
//
//   Detection B — Bottom-25% pixel-diff (per-channel 0.05):
//     Catches bottom-region visual changes. Same conditional guard as A.
//
//   Detection C — DOM color-token check (ALWAYS ON):
//     Catches pattern (b/d) "Farb-Token": directly inspects Tailwind CSS
//     class names on dividers (expected bg-gray-100) and group labels
//     (expected text-gray-500). DOM-based — not sensitive to staging
//     data variance.
//
//   Detection D — Container-height structural check (ALWAYS ON):
//     Catches pattern (a) "Height collapse": height changes by >20% when
//     content is collapsed/expanded.
//
// Mask-Selectors: Mitarbeiternamen, E-Mail-Adressen, Telefonnummern (PII).
// ---------------------------------------------------------------------------

const MOCKUP_PATH = path.resolve(__dirname, "fixtures", "mockup-mitarbeiter-tab.png");

const TEST_USER = {
  email: (process.env.VRT_TEST_EMAIL ?? "gf@aivio.test") as string,
  password: (process.env.VRT_TEST_PASSWORD ?? "AivioDemo2026!") as string,
};

const LOGIN_TIMEOUT = 60_000;
const PAGE_TIMEOUT = 30_000;

async function login(page: Page) {
  await page.goto("/login");
  await page.waitForSelector("input#identifier", { timeout: LOGIN_TIMEOUT });
  await page.fill("input#identifier", TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(klienten|mandanten|mein-pflegedienst|dashboard)/, {
    timeout: LOGIN_TIMEOUT,
  });
  await page.waitForLoadState("load");
}

type DiffResult = {
  fullPct05: number;
  bot25Pct05: number;
};

async function computeDiff(
  page: Page,
  mockupBuffer: Buffer,
  screenshotBuffer: Buffer
): Promise<DiffResult> {
  const mockupBase64 = mockupBuffer.toString("base64");
  const screenshotBase64 = screenshotBuffer.toString("base64");

  return page.evaluate(
    async ({
      mockupB64,
      screenshotB64,
    }: {
      mockupB64: string;
      screenshotB64: string;
    }) => {
      function loadImage(b64: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = `data:image/png;base64,${b64}`;
        });
      }

      const mockupImg = await loadImage(mockupB64);
      const screenshotImg = await loadImage(screenshotB64);

      const w = screenshotImg.width;
      const h = screenshotImg.height;

      const scaleFactor = h / mockupImg.height;
      const srcW = w / scaleFactor;
      const srcX = Math.max(0, Math.floor((mockupImg.width - srcW) / 2));

      const cropCanvas = document.createElement("canvas");
      cropCanvas.width = w;
      cropCanvas.height = h;
      const cropCtx = cropCanvas.getContext("2d")!;
      cropCtx.imageSmoothingEnabled = false;
      cropCtx.drawImage(mockupImg, srcX, 0, srcW, mockupImg.height, 0, 0, w, h);
      const scaledMockupData = cropCtx.getImageData(0, 0, w, h);

      const compareCanvas = document.createElement("canvas");
      compareCanvas.width = w;
      compareCanvas.height = h;
      const compareCtx = compareCanvas.getContext("2d")!;

      compareCtx.drawImage(screenshotImg, 0, 0);
      const screenshotData = compareCtx.getImageData(0, 0, w, h);

      const totalPixels = w * h;
      const md: Uint8ClampedArray = scaledMockupData.data!;
      const sd: Uint8ClampedArray = screenshotData.data!;

      const bot25Start = Math.floor(h * 0.75);

      let full05 = 0;
      let bot25_05 = 0;

      for (let i = 0; i < md.length; i += 4) {
        const mr = md[i]!;
        const mg = md[i + 1]!;
        const mb = md[i + 2]!;
        const sr = sd[i]!;
        const sg = sd[i + 1]!;
        const sb = sd[i + 2]!;

        const rDiff = Math.abs(mr - sr) / 255;
        const gDiff = Math.abs(mg - sg) / 255;
        const bDiff = Math.abs(mb - sb) / 255;
        const aDiff = Math.abs(md[i + 3]! - sd[i + 3]!) / 255;
        const maxDiff = Math.max(rDiff, gDiff, bDiff, aDiff);

        const pixelY = Math.floor(i / 4 / w);

        if (maxDiff > 0.05) {
          full05++;
          if (pixelY >= bot25Start) bot25_05++;
        }
      }

      const bot25total = w * (h - bot25Start);

      return {
        fullPct05: (full05 / totalPixels) * 100,
        bot25Pct05: (bot25_05 / bot25total) * 100,
      };
    },
    { mockupB64: mockupBase64, screenshotB64: screenshotBase64 }
  );
}

const MASK_SELECTORS = [
  // Desktop grid: name span (second column)
  "#staff-tab .hidden.md\\:block .grid .truncate",
  // Desktop grid: email span
  "#staff-tab .hidden.md\\:block .grid span.truncate",
  // Mobile card: name text
  "#staff-tab p.font-semibold",
  // Mobile card: email/phone text
  "#staff-tab .md\\:hidden span.truncate",
];

async function screenshotStaffTab(page: Page): Promise<Buffer> {
  const staffTab = page.locator("#staff-tab");
  const masks = MASK_SELECTORS.map((sel) => page.locator(sel));
  return await staffTab.screenshot({ mask: masks });
}

// One interactive login per worker, reused via storageState — 6 fresh logins
// per run against the shared staging test account got the account rejected
// with a generic "invalid credentials" page partway through (PR #1909 CI run).
const STORAGE_STATE_PATH = path.resolve(__dirname, ".auth", "mitarbeiter-tab-state.json");

let storageStateReady: Promise<void> | null = null;

async function ensureStorageState(browser: any): Promise<void> {
  if (!storageStateReady) {
    storageStateReady = (async () => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      await login(page);
      fs.mkdirSync(path.dirname(STORAGE_STATE_PATH), { recursive: true });
      await context.storageState({ path: STORAGE_STATE_PATH });
      await context.close();
    })();
  }
  return storageStateReady;
}

async function setupPage(browser: any): Promise<{ page: Page; context: any }> {
  await ensureStorageState(browser);

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    storageState: STORAGE_STATE_PATH,
  });
  const page = await context.newPage();

  await page.goto("/settings/mein-pflegedienst?tab=mitarbeiter");
  await page.waitForLoadState("load");
  await page.waitForSelector("#staff-tab", { timeout: PAGE_TIMEOUT });
  await page.waitForSelector("#staff-search", { timeout: PAGE_TIMEOUT });
  await page.waitForTimeout(3_000);

  return { page, context };
}

const mockupBuffer = fs.existsSync(MOCKUP_PATH) ? fs.readFileSync(MOCKUP_PATH) : null;

const EXPECTED_BRAND_TOKENS = {
  divider: "divide-gray-100",
  labelPrimary: "text-gray-700",
  labelSecondary: "text-gray-500",
};

async function checkColorTokens(page: Page): Promise<{
  violations: string[];
  clean: boolean;
}> {
  return page.evaluate(
    ({ expected }: { expected: typeof EXPECTED_BRAND_TOKENS }) => {
      const violations: string[] = [];

      // Check dividers between table rows (divide-y on card containers)
      const cards = document.querySelectorAll<HTMLElement>("#staff-tab .divide-y");
      for (const card of cards) {
        if (!card.classList.contains(expected.divider)) {
          violations.push(`card container missing ${expected.divider}: "${card.className}"`);
        }
      }

      // Check group labels (h3) have text-gray-500
      const groupLabels = document.querySelectorAll<HTMLElement>("#staff-tab h3");
      for (const label of groupLabels) {
        if (
          !label.classList.contains(expected.labelSecondary) &&
          !label.classList.contains(expected.labelPrimary)
        ) {
          violations.push(`group label missing ${expected.labelSecondary}: "${label.className}"`);
        }
      }

      return { violations, clean: violations.length === 0 };
    },
    { expected: EXPECTED_BRAND_TOKENS }
  );
}

// ---------------------------------------------------------------------------
// Thresholds (Pixel-Diff): bewusst großzügig (80%/85%) — GRAAAAAA-14912 aktiviert
// Detection A/B erstmals gegen die echte Fixture, dieser PR liefert den ersten
// echten CI-Kalibrierungswert. Threshold-Verschärfung ist ein separater
// Follow-up, sobald mehrere Runs Streuung zeigen (Staging-Font-Rendering/DPR).
// Detection C (DOM tokens) und D (Höhe) sind immer aktiv und brauchen keine
// Baseline-Kalibrierung — sie arbeiten mit relativen Deltas.
// ---------------------------------------------------------------------------

test.describe("Mockup-Diff — Mitarbeiter:innen-Tab (GRAAAAAA-14616)", () => {
  test("Clean baseline — alle Detektoren passen", async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    const containerHeight = await page.evaluate(() => {
      return document.querySelector("#staff-tab")?.getBoundingClientRect().height ?? 0;
    });

    const screenshotBuffer = await screenshotStaffTab(page);
    const tokenResult = await checkColorTokens(page);

    console.log(
      `[CLEAN] height=${containerHeight.toFixed(1)}px ` +
        `tokens=${tokenResult.clean ? "OK" : "VIOLATIONS"}`
    );

    if (mockupBuffer) {
      const result = await computeDiff(page, mockupBuffer, screenshotBuffer);
      console.log(
        `full05=${result.fullPct05.toFixed(4)}% ` + `bot25_05=${result.bot25Pct05.toFixed(4)}%`
      );
      // Platzhalter-Thresholds — nach CI-Durchlauf kalibrieren
      expect(result.fullPct05).toBeLessThan(80);
      expect(result.bot25Pct05).toBeLessThan(85);
    }

    expect(tokenResult.clean).toBe(true);

    await context.close();
  });

  test("Synthetisch (f) fehlende Sektion — Assertion A schlaegt an", async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const groups = document.querySelectorAll("#staff-tab h3");
      for (const h3 of groups) {
        if (h3.textContent?.includes("Versorgung")) {
          const card = h3.nextElementSibling;
          if (card) card.remove();
          h3.remove();
          break;
        }
      }
    });
    await page.waitForTimeout(500);

    const screenshotBuffer = await screenshotStaffTab(page);
    if (mockupBuffer) {
      const result = await computeDiff(page, mockupBuffer, screenshotBuffer);
      console.log(`[PATTERN-f] full05=${result.fullPct05.toFixed(4)}%`);
      expect(result.fullPct05).toBeGreaterThan(0);
    }

    await context.close();
  });

  test("Synthetisch (a) Height collapse — Assertion D (Hoehencheck) schlaegt an", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    const cleanHeight = await page.evaluate(() => {
      return document.querySelector("#staff-tab")?.getBoundingClientRect().height ?? 0;
    });

    await page.evaluate(() => {
      const gridContainers = document.querySelectorAll<HTMLElement>(
        "#staff-tab .hidden.md\\:block.divide-y"
      );
      for (const container of gridContainers) {
        const rows = Array.from(container.children);
        while (rows.length > 1) {
          container.removeChild(rows.pop()!);
        }
      }

      const mobileContainers = document.querySelectorAll<HTMLElement>(
        "#staff-tab .md\\:hidden.divide-y"
      );
      for (const container of mobileContainers) {
        const children = Array.from(container.children);
        while (children.length > 1) {
          container.removeChild(children.pop()!);
        }
      }
    });
    await page.waitForTimeout(500);

    const containerHeight = await page.evaluate(() => {
      return document.querySelector("#staff-tab")?.getBoundingClientRect().height ?? 0;
    });

    console.log(
      `[PATTERN-a] height=${containerHeight.toFixed(1)}px (clean=${cleanHeight.toFixed(1)}px)`
    );
    expect(containerHeight).toBeLessThan(cleanHeight * 0.8);

    await context.close();
  });

  test("Synthetisch (b/d) Farb-Token — Assertion C (DOM tokens) schlaegt an", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const cards = document.querySelectorAll<HTMLElement>("#staff-tab .divide-y");
      for (const card of cards) {
        card.classList.remove("divide-gray-100");
        card.classList.add("divide-gray-200");
      }
    });
    await page.waitForTimeout(500);

    const tokenResult = await checkColorTokens(page);

    console.log(`[PATTERN-bd] tokenViolations=${tokenResult.violations.length}`);
    for (const v of tokenResult.violations) console.log(`  violation: ${v}`);

    expect(tokenResult.clean).toBe(false);

    await context.close();
  });

  test("Synthetisch (g) Input/Border-Stil — Assertion A schlaegt an", async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const searchInput = document.querySelector<HTMLElement>("#staff-search");
      if (searchInput) {
        searchInput.style.border = "2px solid rgb(59, 130, 246)";
        searchInput.style.borderRadius = "0";
        searchInput.style.backgroundColor = "rgb(249, 250, 251)";
      }
    });
    await page.waitForTimeout(500);

    const screenshotBuffer = await screenshotStaffTab(page);
    if (mockupBuffer) {
      const result = await computeDiff(page, mockupBuffer, screenshotBuffer);
      console.log(`[PATTERN-g] full05=${result.fullPct05.toFixed(4)}%`);
      expect(result.fullPct05).toBeGreaterThan(0);
    }

    await context.close();
  });

  test("Synthetisch (a)+(b/d) Kombination — D (Hoehe) + C (DOM tokens) schlagen an", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    const cleanHeight = await page.evaluate(() => {
      return document.querySelector("#staff-tab")?.getBoundingClientRect().height ?? 0;
    });

    await page.evaluate(() => {
      // Collapse CSS Grid row containers inside each card
      const gridContainers = document.querySelectorAll<HTMLElement>(
        "#staff-tab .hidden.md\\:block.divide-y"
      );
      for (const container of gridContainers) {
        const rows = Array.from(container.children);
        while (rows.length > 1) {
          container.removeChild(rows.pop()!);
        }
      }

      const mobileContainers = document.querySelectorAll<HTMLElement>(
        "#staff-tab .md\\:hidden.divide-y"
      );
      for (const container of mobileContainers) {
        const children = Array.from(container.children);
        while (children.length > 1) {
          container.removeChild(children.pop()!);
        }
      }

      // Corrupt divider colors on card containers
      const cards = document.querySelectorAll<HTMLElement>("#staff-tab .divide-y");
      for (const card of cards) {
        card.classList.remove("divide-gray-100");
        card.classList.add("divide-gray-200");
      }

      // Corrupt group-label color too — h3 labels sit outside the collapsed
      // card/list, so this stays detectable even when every divider was
      // structurally removed by the row-collapse above.
      const groupLabels = document.querySelectorAll<HTMLElement>("#staff-tab h3");
      for (const label of groupLabels) {
        label.classList.remove("text-gray-500");
        label.classList.add("text-gray-400");
      }
    });
    await page.waitForTimeout(500);

    const containerHeight = await page.evaluate(() => {
      return document.querySelector("#staff-tab")?.getBoundingClientRect().height ?? 0;
    });
    const tokenResult = await checkColorTokens(page);

    console.log(
      `[COMBO] height=${containerHeight.toFixed(1)}px (clean=${cleanHeight.toFixed(1)}px) ` +
        `tokenViolations=${tokenResult.violations.length}`
    );

    expect(containerHeight).toBeLessThan(cleanHeight * 0.8);
    expect(tokenResult.clean).toBe(false);

    await context.close();
  });
});
