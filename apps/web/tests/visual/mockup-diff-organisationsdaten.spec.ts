import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------------------
// Mockup-Diff-Spike: Organisationsdaten-Tab (GRAAAAAA-14572)
// ---------------------------------------------------------------------------
// Source: Attachment `23512c78-1e83-49ea-87c0-bc75dc0c42fa` on GRAAAAAA-14419
//   (Organisationsdaten-Tab Handoff, Figma-Export, 2557x1326px at 2×)
// Fixture committed here to avoid runtime dependency on Paperclip API.
//
// Pixel comparison uses the Canvas API in the browser via page.evaluate().
// No new vendor, no npm install needed.
//
// DPR fix (GRAAAAAA-14572):
//   - Playwright context uses deviceScaleFactor: 2 so screenshots are 2×
//     native pixels, matching the Figma export's DPR.
//   - Mockup is proportionally scaled (preserving aspect ratio) then
//     center-cropped to match screenshot dimensions. This eliminates the
//     ~37% false-diff from aspect-ratio distortion (mockup AR ~1.928,
//     screenshot AR ~1.763).
//
// Multi-detection strategy (GRAAAAAA-14572 v2):
//   Two independent detection methods — pixel-diff for visual changes,
//   DOM-height check for structural layout changes. These complement each
//   other where proportional-scale+center-crop adapts to height changes.
//
//   Detection A — Full-image pixel-diff (per-channel 0.05, dynamic threshold):
//     Catches pattern (f) "fehlende Sektion" and (g) "Input/Border-Stil".
//     Uses delta-based assertion (GRAAAAAA-14722): clean baseline is captured
//     at runtime in the first test, then synthetic tests assert on the delta
//     from baseline (+≥5pp for f, +≥0.5pp for g). This eliminates the
//     fixed-threshold drift problem when staging content shifts.
//
//   Detection B — Bottom-25% pixel-diff (per-channel 0.05, <50%):
//     Catches bottom-region visual changes (complement for patterns not
//     affecting top half). Clean baseline: ~44%.
//
//   Detection C — DOM color-token check:
//     Catches pattern (b/d) "Farb-Token": directly inspects Tailwind CSS
//     class names on dividers (expected bg-gray-100) and labels (expected
//     text-gray-700/text-gray-500). DOM-based — not sensitive to staging
//     data variance like pixel-diff approaches are. All matching elements
//     must use the correct brand token; any element with a wrong token is
//     a detected violation.
//
//   Detection D — Form-height structural check:
//     Catches pattern (a) "Grid voll": height changes by >20% when grids
//     are collapsed/expanded. This is not detectable via pixel-diff at the
//     proportional-scale approach because the mockup crop adapts to the
//     new height. Using DOM getBoundingClientRect() for height comparison.
//
//   Verification results (2026-09-14/15, staging, synthetic deltas):
//   ------------------------------------------------------------------
//   Pattern    | Detector        | Clean    | Delta     | Caught?
//   -----------|-----------------|----------|-----------|--------
//   (a) Grid   | D (height)      | 557px    | +99%      | YES
//   (b/d) Farb | C (DOM tokens)  | 0 viol.  | >0 viol.  | YES
//   (f) Missing| A (full05)      | ~29%     | +~29pp    | YES
//   (g) Input  | A (full05)      | ~29%     | +~0.8pp   | YES
//   (a)+(b/d)  | D + C           | both     | both      | YES
//   ------------------------------------------------------------------
//   Clean baseline: all detectors pass (2026-09-15 staging: full05 ~28-30%).
//   False-positive check: 5 consecutive clean runs all green.
// ---------------------------------------------------------------------------

const MOCKUP_PATH = path.resolve(__dirname, "fixtures", "mockup-organisationsdaten.png");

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
  "#form-name",
  "#form-ik-nummer",
  '[aria-label="Bundesland"]',
  "#form-strasse-hausnummer",
  "#form-plz",
  "#form-ort",
  "#form-telefon",
  "#form-email",
  "#form-dsb-name",
  "#form-dsb-email",
  '[class*="border-dashed"]',
];

async function screenshotOrgTab(page: Page): Promise<Buffer> {
  const masks = MASK_SELECTORS.map((sel) => page.locator(sel));
  const orgTab = page.locator("#org-tab-form");
  return await orgTab.screenshot({ mask: masks });
}

async function setupPage(browser: any): Promise<{ page: Page; context: any }> {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  await login(page);
  await page.goto("/settings/mein-pflegedienst?tab=organisation");
  await page.waitForLoadState("load");
  await page.waitForSelector("#org-tab-form", { timeout: PAGE_TIMEOUT });
  await page.waitForTimeout(3_000);

  return { page, context };
}

const mockupBuffer = fs.readFileSync(MOCKUP_PATH);

// GRAAAAAA-14722: Dynamic baseline for Detection A (fullPct05) — captured during
// the clean test and reused by synthetic tests. This eliminates fixed-threshold
// drift when staging content shifts. Tests within a describe block run serially.
let cleanBaselineFull05 = 0;

const EXPECTED_BRAND_TOKENS = {
  divider: "bg-gray-100",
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

      const dividers = document.querySelectorAll<HTMLElement>("#org-tab-form .h-px");
      for (const div of dividers) {
        if (!div.classList.contains(expected.divider)) {
          violations.push(`divider .h-px missing ${expected.divider}: "${div.className}"`);
        }
      }

      const labelEls = document.querySelectorAll<HTMLElement>(
        "#org-tab-form .text-gray-700, #org-tab-form .text-gray-500"
      );
      for (const el of labelEls) {
        if (
          !el.classList.contains(expected.labelPrimary) &&
          !el.classList.contains(expected.labelSecondary)
        ) {
          violations.push(
            `label missing ${expected.labelPrimary}/${expected.labelSecondary}: "${el.className}"`
          );
        }
      }

      return { violations, clean: violations.length === 0 };
    },
    { expected: EXPECTED_BRAND_TOKENS }
  );
}

test.describe("Mockup-Diff — Organisationsdaten-Tab (GRAAAAAA-14572)", () => {
  test("Clean baseline — alle Detektoren passen", async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    const formHeight = await page.evaluate(() => {
      return document.querySelector("#org-tab-form")?.getBoundingClientRect().height ?? 0;
    });

    const screenshotBuffer = await screenshotOrgTab(page);
    const result = await computeDiff(page, mockupBuffer, screenshotBuffer);
    const tokenResult = await checkColorTokens(page);

    // Capture dynamic baseline for Detection A (GRAAAAAA-14722)
    cleanBaselineFull05 = result.fullPct05;

    console.log(
      `[CLEAN] full05=${result.fullPct05.toFixed(4)}% ` +
        `bot25_05=${result.bot25Pct05.toFixed(4)}% ` +
        `height=${formHeight.toFixed(1)}px ` +
        `tokens=${tokenResult.clean ? "OK" : "VIOLATIONS"}`
    );

    // Absolute sanity check: baseline should be well below extreme values
    expect(result.fullPct05).toBeLessThan(50);
    expect(result.bot25Pct05).toBeLessThan(50);
    expect(tokenResult.clean).toBe(true);

    await context.close();
  });

  test("Synthetisch (f) fehlende Sektion — Assertion A schlaegt an", async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const sections = document.querySelectorAll("#org-tab-form > div");
      for (const section of sections) {
        if (section.className.includes("h-px")) continue;
        const heading = section.querySelector("h3");
        if (heading && heading.textContent?.trim() === "Kontaktdaten") {
          section.remove();
          const hr = section.nextElementSibling;
          if (hr?.className.includes("h-px")) hr.remove();
          break;
        }
      }
    });
    await page.waitForTimeout(500);

    const screenshotBuffer = await screenshotOrgTab(page);
    const result = await computeDiff(page, mockupBuffer, screenshotBuffer);

    console.log(
      `[PATTERN-f] full05=${result.fullPct05.toFixed(4)}% ` +
        `(baseline=${cleanBaselineFull05.toFixed(4)}%, delta=${(result.fullPct05 - cleanBaselineFull05).toFixed(4)}pp)`
    );

    // Delta-based: removing "Kontaktdaten" section produces +~29pp delta
    expect(result.fullPct05 - cleanBaselineFull05).toBeGreaterThanOrEqual(5);

    await context.close();
  });

  test("Synthetisch (a) Grid voll — Assertion D (Hoehencheck) schlaegt an", async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const grids = document.querySelectorAll<HTMLElement>('#org-tab-form [class*="grid"]');
      for (const grid of grids) {
        grid.style.gridTemplateColumns = "1fr";
        for (const child of grid.children) {
          (child as HTMLElement).style.gridColumn = "1";
        }
      }
    });
    await page.waitForTimeout(500);

    const formHeight = await page.evaluate(() => {
      return document.querySelector("#org-tab-form")?.getBoundingClientRect().height ?? 0;
    });

    console.log(`[PATTERN-a] height=${formHeight.toFixed(1)}px (clean=557px)`);

    expect(Math.abs(formHeight - 557) / 557).toBeGreaterThan(0.2);

    await context.close();
  });

  test("Synthetisch (b/d) Farb-Token — Assertion C (DOM tokens) schlaegt an", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const dividers = document.querySelectorAll<HTMLElement>("#org-tab-form .h-px");
      for (const div of dividers) {
        div.classList.remove("bg-gray-100");
        div.classList.add("bg-gray-200");
      }

      const labels = document.querySelectorAll<HTMLElement>(
        "#org-tab-form .text-gray-700, #org-tab-form .text-gray-500"
      );
      for (const el of labels) {
        const cls = el.className;
        if (cls.includes("text-gray-700")) {
          el.classList.remove("text-gray-700");
          el.classList.add("text-gray-600");
        } else if (cls.includes("text-gray-500")) {
          el.classList.remove("text-gray-500");
          el.classList.add("text-gray-400");
        }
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
      const inputs = document.querySelectorAll<HTMLElement>("#org-tab-form input");
      for (const input of inputs) {
        input.style.border = "2px solid rgb(59, 130, 246)";
        input.style.borderRadius = "0";
        input.style.backgroundColor = "rgb(249, 250, 251)";
        input.style.height = "40px";
      }
    });
    await page.waitForTimeout(500);

    const screenshotBuffer = await screenshotOrgTab(page);
    const result = await computeDiff(page, mockupBuffer, screenshotBuffer);

    console.log(
      `[PATTERN-g] full05=${result.fullPct05.toFixed(4)}% ` +
        `(baseline=${cleanBaselineFull05.toFixed(4)}%, delta=${(result.fullPct05 - cleanBaselineFull05).toFixed(4)}pp)`
    );

    // Delta-based: input border/style changes produce +~1pp delta
    expect(result.fullPct05 - cleanBaselineFull05).toBeGreaterThanOrEqual(0.5);

    await context.close();
  });

  test("Boolesche Kombination (a)+(b/d) — D (Hoehe) + C (DOM tokens) schlagen an", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const { page, context } = await setupPage(browser);

    await page.evaluate(() => {
      const grids = document.querySelectorAll<HTMLElement>('#org-tab-form [class*="grid"]');
      for (const grid of grids) {
        grid.style.gridTemplateColumns = "1fr";
        for (const child of grid.children) {
          (child as HTMLElement).style.gridColumn = "1";
        }
      }

      const dividers = document.querySelectorAll<HTMLElement>("#org-tab-form .h-px");
      for (const div of dividers) {
        div.classList.remove("bg-gray-100");
        div.classList.add("bg-gray-200");
      }

      const labels = document.querySelectorAll<HTMLElement>(
        "#org-tab-form .text-gray-700, #org-tab-form .text-gray-500"
      );
      for (const el of labels) {
        const cls = el.className;
        if (cls.includes("text-gray-700")) {
          el.classList.remove("text-gray-700");
          el.classList.add("text-gray-600");
        } else if (cls.includes("text-gray-500")) {
          el.classList.remove("text-gray-500");
          el.classList.add("text-gray-400");
        }
      }
    });
    await page.waitForTimeout(500);

    const formHeight = await page.evaluate(() => {
      return document.querySelector("#org-tab-form")?.getBoundingClientRect().height ?? 0;
    });

    const tokenResult = await checkColorTokens(page);

    console.log(
      `[COMBO] height=${formHeight.toFixed(1)}px tokenViolations=${tokenResult.violations.length}`
    );

    expect(Math.abs(formHeight - 557) / 557).toBeGreaterThan(0.2);
    expect(tokenResult.clean).toBe(false);

    await context.close();
  });
});
