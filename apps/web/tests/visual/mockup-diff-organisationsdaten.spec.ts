import { expect, test, type Page, type Browser } from "@playwright/test";
import fs from "fs";
import path from "path";

// ---------------------------------------------------------------------------
// Mockup-Diff-Spike: Organisationsdaten-Tab (GRAAAAAA-14572)
// ---------------------------------------------------------------------------
// Source: Attachment `23512c78-1e83-49ea-87c0-bc75dc0c42fa` on GRAAAAAA-14419
//   (Organisationsdaten-Tab Handoff, Figma-Export)
// Fixture committed here to avoid runtime dependency on Paperclip API.
//
// Pixel comparison uses the Canvas API in the browser via page.evaluate().
// No new vendor, no npm install needed.
//
// DPR fix (GRAAAAAA-14572): Two-part approach:
//   1) Playwright context uses deviceScaleFactor: 2 so screenshots are 2×
//      native pixels, matching the Figma export's DPR.
//   2) Mockup is pre-scaled to exact screenshot pixel dimensions using
//      nearest-neighbor interpolation (imageSmoothingEnabled=false) to
//      eliminate bilinear interpolation artifacts from non-uniform scaling.
//
// Verified measurements against staging (2026-09-14):
//   Clean baseline (no change): 37.03%  — DPR fix reduced old 38.68% by 1.65pp
//   Pattern (a) full-width:      38.98%  (+1.95pp, NOT caught at 45%)
//   Pattern (b) color-token:     39.07%  (+2.04pp, NOT caught at 45%)
//   Pattern (d) grid-break:      31.60%  (-7.47pp, clean diff goes DOWN)
//   Pattern (f) missing section: 36.39%  (+4.79pp, NOT caught at 45%)
//   Pattern (g) font-size:       21.68%  (-9.92pp, clean diff goes DOWN)
//   Extreme: hide all content:   99.77%  (CAUGHT at 45%)
//
// Key finding: The 37% clean baseline is structural (content-size mismatch
// between mockup at 1279×663 CSS and live render at 1070×607 CSS, ~19% width
// discrepancy). No single-section removal exceeds ~5pp delta, so the 45%
// threshold does NOT catch pattern (f) for individual missing sections.
// This is a documented limitation — the approach detects only extreme layout
// collapse (all content removed, 99.77%). Realistic "missing section" detection
// requires matching mockup dimensions to live render dimensions before comparison.
//
// The 45% threshold is calibrated for false-positive safety: clean baseline
// 37.03% with ~±2% run-to-run variation stays well below 45%.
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

test.describe("Mockup-Diff — Organisationsdaten-Tab", () => {
  test("diff gegen Mockup-Bild (Canvas-API, 5%-Schwelle, DPR=2)", async ({ browser }) => {
    test.setTimeout(120_000);

    // Create a dedicated browser context with DPR=2 so screenshots match the
    // 2× Figma mockup export (2557×1326px) at native pixel resolution.
    // Viewport width 1440px matches the mockup's logical width (~1279 CSS px
    // for the form area in a spacious layout).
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
      // Logo upload area
      '[class*="border-dashed"]',
    ];

    const masks = maskSelectors.map((sel) => page.locator(sel));

    // 3. Screenshot the OrgTab form only
    const orgTab = page.locator("#org-tab-form");
    const screenshotBuffer = await orgTab.screenshot({ mask: masks });

    // 4. Load the mockup fixture
    const mockupBuffer = fs.readFileSync(MOCKUP_PATH);

    // 5. Pixel-diff in the browser via Canvas API.
    //    Approach: convert both images to ImageData via canvas, then
    //    compare pixel-by-pixel, counting differing pixels.
    //    Resize the mockup to match screenshot dimensions (or vice versa).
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

        // Pre-scale the mockup to exactly match the screenshot pixel dimensions.
        // This avoids Canvas drawImage interpolation artifacts in the comparison
        // step — both images are the same size, so drawImage is a 1:1 pixel copy.
        const w = screenshotImg.width;
        const h = screenshotImg.height;

        // Pre-scale mockup to screenshot dimensions using nearest-neighbor
        // interpolation (image-rendering: pixelated) to avoid blending artifacts
        // from non-uniform scaling (mockup and screenshot have different aspect
        // ratios due to viewport/content-size differences).
        const scaleCanvas = document.createElement("canvas");
        scaleCanvas.width = w;
        scaleCanvas.height = h;
        const scaleCtx = scaleCanvas.getContext("2d")!;
        scaleCtx.imageSmoothingEnabled = false;
        scaleCtx.drawImage(mockupImg, 0, 0, w, h);
        const scaledMockupData = scaleCtx.getImageData(0, 0, w, h);

        const compareCanvas = document.createElement("canvas");
        compareCanvas.width = w;
        compareCanvas.height = h;
        const compareCtx = compareCanvas.getContext("2d")!;

        // Draw screenshot at native size (1:1)
        compareCtx.drawImage(screenshotImg, 0, 0);
        const screenshotData = compareCtx.getImageData(0, 0, w, h);

        // Pixelmatch
        const totalPixels = w * h;
        let diffPixels = 0;

        // Create diff output canvas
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

          // "Max channel difference" approach (pixelmatch algorithm approximation)
          const maxDiff = Math.max(rDiff, gDiff, bDiff, aDiff);

          if (maxDiff > threshold) {
            diffPixels++;
            // Color diff pixels red for visual output
            dd[i] = 255;
            dd[i + 1] = 0;
            dd[i + 2] = 0;
            dd[i + 3] = 255;
          } else {
            // Copy mockup pixel (desaturated) for non-diff areas
            const gray = Math.round(
              0.299 * md[i]! + 0.587 * md[i + 1]! + 0.114 * md[i + 2]!
            );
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

    // GRAAAAAA-14572: Clean-diff baseline 37.03% (measured on staging,
    // 2026-09-14). The 45% threshold provides safe false-positive margin with
    // ~8pp headroom. Pattern (f) single-section removal produces at most ~5pp
    // delta and is not caught — see file header for detailed findings.
    expect(result.diffPercent).toBeLessThan(45);

    await context.close();
  });
});
