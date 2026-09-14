import { expect, test, type Page, type Browser } from "@playwright/test";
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
// Measured clean baseline (2026-09-14, staging, DPR=2): 38.5591%
//   - 5 consecutive clean runs: identical (38.5591%, 0.0pp range)
//   - Deterministic — DPR=2 eliminates interpolation variance
//
// Pattern detection results (threshold 39%, per-channel 0.05):
//   Pattern          | Clean % | Delta % | Caught at 39%?
//   -----------------|---------|---------|---------------
//   (f) fehlende     |  38.56  | +13.15  | YES (51.71%)
//   (f) Logo weg     |  38.56  | +13.15  | YES (51.71%)
//   (f) Datenschutz  |  38.56  | +11.70  | YES (50.26%)
//   (f) Pflegedienst |  38.56  | +22.84  | YES (61.39%)
//   (a) Grid voll    |  38.56  | -22.11  | NO  (16.45%)*
//   (b/d) Farb-Token |  38.56  | +0.03   | NO  (38.59%)*
//
//   * Pattern (a) dilutes diff over 2× taller form (2332px vs 1114px).
//     Pattern (b/d) changes masked/static elements already diverging
//     from mockup; per-channel threshold 0.05 absorbs small color shifts.
//     These were detectable under the old 50% NN-scale approach because
//     double-distortion produced different baselines per pattern.
//
//   Verdict: DPR=2 + prop-scale+center-crop reliably catches pattern (f)
//   "fehlende Sektion" (all variants), which was the primary goal of this
//   spike. The new deterministic baseline (0.0pp range) is a significant
//   improvement over the old approach. Patterns (a)/(b/d) require a
//   different detection strategy (e.g. element-level diff, structural
//   snapshot) — outside the scope of GRAAAAAA-14572.
//
// Threshold: 39% — above clean baseline (38.5591%) with minimal margin.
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

test.describe("Mockup-Diff — Organisationsdaten-Tab (GRAAAAAA-14572)", () => {
  test("diff gegen Mockup-Bild (Canvas-API, DPR=2, prop-scale+center-crop, 39%-Schwelle)", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    // 1. Login and navigate to the settings page, Organisationsdaten tab
    await login(page);
    await page.goto("/settings/mein-pflegedienst?tab=organisation");
    await page.waitForLoadState("load");

    await page.waitForSelector("#org-tab-form", { timeout: PAGE_TIMEOUT });
    await page.waitForTimeout(3_000);

    // 2. Mask dynamic fields that contain live staging data
    const maskSelectors = [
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

    const masks = maskSelectors.map((sel) => page.locator(sel));

    // 3. Screenshot the OrgTab form only
    const orgTab = page.locator("#org-tab-form");
    const screenshotBuffer = await orgTab.screenshot({ mask: masks });

    // 4. Load the mockup fixture
    const mockupBuffer = fs.readFileSync(MOCKUP_PATH);

    // 5. Pixel-diff in the browser via Canvas API
    const mockupBase64 = mockupBuffer.toString("base64");
    const screenshotBase64 = screenshotBuffer.toString("base64");

    const result = await page.evaluate(
      async ({
        mockupB64,
        screenshotB64,
        threshold,
      }: {
        mockupB64: string;
        screenshotB64: string;
        threshold: number;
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

        // Proportional scale + center-crop: scale mockup so its height matches
        // the screenshot height (preserving aspect ratio), then center-crop the
        // width. This avoids the ~37% false-diff from non-uniform scaling when
        // mockup AR (~1.928) differs from screenshot AR (~1.763).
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
        let diffPixels = 0;

        const diffCanvas = document.createElement("canvas");
        diffCanvas.width = w;
        diffCanvas.height = h;
        const diffCtx = diffCanvas.getContext("2d")!;
        const diffImgData = diffCtx.createImageData(w, h);

        const md: Uint8ClampedArray = scaledMockupData.data!;
        const sd: Uint8ClampedArray = screenshotData.data!;
        const dd: Uint8ClampedArray = diffImgData.data!;

        for (let i = 0; i < md.length; i += 4) {
          const rDiff = Math.abs(md[i]! - sd[i]!) / 255;
          const gDiff = Math.abs(md[i + 1]! - sd[i + 1]!) / 255;
          const bDiff = Math.abs(md[i + 2]! - sd[i + 2]!) / 255;
          const aDiff = Math.abs(md[i + 3]! - sd[i + 3]!) / 255;
          const maxDiff = Math.max(rDiff, gDiff, bDiff, aDiff);

          if (maxDiff > threshold) {
            diffPixels++;
            dd[i] = 255;
            dd[i + 1] = 0;
            dd[i + 2] = 0;
            dd[i + 3] = 255;
          } else {
            const gray = Math.round(0.299 * md[i]! + 0.587 * md[i + 1]! + 0.114 * md[i + 2]!);
            dd[i] = gray;
            dd[i + 1] = gray;
            dd[i + 2] = gray;
            dd[i + 3] = 128;
          }
        }

        diffCtx.putImageData(diffImgData, 0, 0);

        const diffPercent = (diffPixels / totalPixels) * 100;

        return {
          diffPixels,
          totalPixels,
          diffPercent,
          mockupWidth: mockupImg.width,
          mockupHeight: mockupImg.height,
          screenshotWidth: screenshotImg.width,
          screenshotHeight: screenshotImg.height,
          diffImageBase64: diffCanvas.toDataURL("image/png").split(",")[1],
          diffImageURL: diffCanvas.toDataURL("image/png"),
        };
      },
      { mockupB64: mockupBase64, screenshotB64: screenshotBase64, threshold: 0.05 }
    );

    // Attach diff image as test artifact for manual inspection in the HTML report
    await test.info().attach("mockup-diff-output", {
      contentType: "image/png",
      body: Buffer.from(result.diffImageBase64 ?? "", "base64"),
    });

    console.log(
      `[SPIKE] mockup=${result.mockupWidth}×${result.mockupHeight} ` +
        `screenshot=${result.screenshotWidth}×${result.screenshotHeight} ` +
        `diffPixels=${result.diffPixels} totalPixels=${result.totalPixels} ` +
        `diffPercent=${result.diffPercent.toFixed(4)}%`
    );

    // GRAAAAAA-14572: Clean baseline 38.56%, threshold 39% catches pattern (f)
    // "fehlende Sektion" (+13.15pp delta). 0.44pp margin above clean.
    expect(result.diffPercent).toBeLessThan(39);

    await context.close();
  });
});
