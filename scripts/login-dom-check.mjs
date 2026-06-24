/**
 * Login layout DOM position check for GRAAAAAA-6518 Done-Gate
 * Checks Ring and Auth-Card x-center alignment at 1440x900 and 375x812
 *
 * Usage: node scripts/login-dom-check.mjs
 * Env: CHECK_URL (default: https://staging.orai.care/login)
 *      PLAYWRIGHT_BROWSERS_PATH (default: /paperclip/.cache/ms-playwright)
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || '/paperclip/.cache/ms-playwright';

// Use the pnpm-installed playwright
const playwrightPath = join(__dirname, '../node_modules/.pnpm/playwright@1.59.1/node_modules/playwright');
const require = createRequire(import.meta.url);
const { chromium } = require(playwrightPath);

const URL = process.env.CHECK_URL || 'https://staging.orai.care/login';

async function checkViewport(browser, width, height, label) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });

  // Wait for content to load
  await page.waitForSelector('[class*="login-page"]', { timeout: 10000 }).catch(() => {});

  const positions = await page.evaluate(() => {
    // Find ring host
    const ringEl = document.querySelector('[class*="ring-host"]') ||
                   document.querySelector('[class*="ringHost"]') ||
                   document.querySelector('canvas');

    // Find auth card
    const authEl = document.querySelector('[class*="auth-card"]') ||
                   document.querySelector('[class*="authCard"]');

    const result = {
      ring: null,
      authCard: null,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };

    if (ringEl) {
      const rect = ringEl.getBoundingClientRect();
      result.ring = {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
        xCenter: Math.round(rect.left + rect.width / 2),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    }

    if (authEl) {
      const rect = authEl.getBoundingClientRect();
      result.authCard = {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
        xCenter: Math.round(rect.left + rect.width / 2),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    }

    return result;
  });

  await context.close();

  const frameCenterX = Math.round(width / 2);
  const tolerance = 30;
  const checks = [];

  if (positions.ring) {
    const ringDiff = Math.abs(positions.ring.xCenter - frameCenterX);
    checks.push({ name: 'Ring x-center', pass: ringDiff <= tolerance, diff: ringDiff, expected: frameCenterX, actual: positions.ring.xCenter });
  } else {
    checks.push({ name: 'Ring x-center', pass: false, diff: null, expected: frameCenterX, actual: 'NOT_FOUND' });
  }

  if (positions.authCard) {
    const cardDiff = Math.abs(positions.authCard.xCenter - frameCenterX);
    checks.push({ name: 'Auth-Card x-center', pass: cardDiff <= tolerance, diff: cardDiff, expected: frameCenterX, actual: positions.authCard.xCenter });
  } else {
    checks.push({ name: 'Auth-Card x-center', pass: false, diff: null, expected: frameCenterX, actual: 'NOT_FOUND' });
  }

  if (positions.ring && positions.authCard) {
    const belowRing = positions.authCard.top > positions.ring.bottom;
    checks.push({ name: 'Auth-Card below Ring', pass: belowRing, detail: `AuthCard.top=${positions.authCard.top} > Ring.bottom=${positions.ring.bottom}` });
  }

  return { label, width, height, positions, checks, allPass: checks.every(c => c.pass), frameCenterX };
}

(async () => {
  console.log(`\nDOM Position Check — ${URL}`);

  const browser = await chromium.launch({ headless: true });
  const results = [];

  try {
    results.push(await checkViewport(browser, 1440, 900, 'Desktop 1440x900'));
    results.push(await checkViewport(browser, 375, 812, 'Mobile 375x812'));
  } finally {
    await browser.close();
  }

  results.forEach(r => {
    console.log(`\n=== ${r.label} ===`);
    console.log(`Frame center X: ${r.frameCenterX}`);
    if (r.positions.ring) {
      console.log(`Ring: x-center=${r.positions.ring.xCenter}, bottom=${r.positions.ring.bottom}, size=${r.positions.ring.width}x${r.positions.ring.height}`);
    }
    if (r.positions.authCard) {
      console.log(`Auth-Card: x-center=${r.positions.authCard.xCenter}, top=${r.positions.authCard.top}, size=${r.positions.authCard.width}x${r.positions.authCard.height}`);
    }
    r.checks.forEach(c => {
      const icon = c.pass ? '✅' : '❌';
      const detail = c.diff !== undefined && c.diff !== null
        ? `(diff: ${c.diff}px, expected ~${c.expected}, got ${c.actual})`
        : (c.detail || '');
      console.log(`${icon} ${c.name} ${detail}`);
    });
  });

  console.log('\n=== SUMMARY ===');
  const allPass = results.every(r => r.allPass);
  results.forEach(r => {
    console.log(`${r.allPass ? '✅' : '❌'} ${r.label}: ${r.checks.filter(c=>c.pass).length}/${r.checks.length} checks passed`);
  });

  if (!allPass) {
    console.log('\nRESULT: FAILED');
    process.exit(1);
  } else {
    console.log('\nRESULT: PASSED');
    process.exit(0);
  }
})();
