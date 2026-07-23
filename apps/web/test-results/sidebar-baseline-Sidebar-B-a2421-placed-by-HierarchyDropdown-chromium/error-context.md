# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sidebar-baseline.spec.ts >> Sidebar Baseline — Desktop Expanded >> expanded — mandant avatar replaced by HierarchyDropdown
- Location: tests/visual/sidebar-baseline.spec.ts:161:7

# Error details

```
TimeoutError: page.waitForURL: Timeout 60000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Page snapshot

```yaml
- generic [active]:
  - generic [ref=e1]:
    - generic [ref=e2]:
      - button "DE" [ref=e3] [cursor=pointer]
      - generic [ref=e4]: /
      - button "EN" [ref=e5] [cursor=pointer]
    - generic [ref=e8]:
      - generic [ref=e9]:
        - button "KI-Assistent öffnen" [ref=e11] [cursor=pointer]
        - img "Orai care" [ref=e19]
        - paragraph [ref=e20]: AI-Native Cloud-Software
      - generic [ref=e21]:
        - generic [ref=e22]:
          - img [ref=e23]
          - generic [ref=e25]: DSGVO
        - generic [ref=e27]:
          - img [ref=e28]
          - generic [ref=e31]: Hosting DE
        - generic [ref=e33]:
          - img [ref=e34]
          - generic [ref=e37]: SSL/TLS
    - generic [ref=e38]:
      - generic [ref=e40]:
        - generic [ref=e41]: Anmelden
        - alert [ref=e42]: Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.
        - generic [ref=e43]:
          - generic [ref=e44]:
            - generic [ref=e46]: E-Mail-Adresse
            - textbox "E-Mail-Adresse" [ref=e48]:
              - /placeholder: anna.bachmann@pflegedienst.de
              - text: gf@aivio.test
          - generic [ref=e49]:
            - generic [ref=e50]:
              - generic [ref=e51]: Passwort
              - link "vergessen?" [ref=e52] [cursor=pointer]:
                - /url: /reset-password
            - generic [ref=e53]:
              - textbox "Passwort" [ref=e54]:
                - /placeholder: ••••••••••
                - text: AivioDemo2026!
              - button "Passwort anzeigen" [ref=e55] [cursor=pointer]:
                - img [ref=e56]
          - alert [ref=e59]: Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.
          - button "Anmelden →" [ref=e60] [cursor=pointer]:
            - text: Anmelden
            - generic [ref=e61]: →
          - generic [ref=e62]: oder
          - button "Mit Passkey / Face ID anmelden" [ref=e63] [cursor=pointer]:
            - img [ref=e64]
            - text: Mit Passkey / Face ID anmelden
          - generic [ref=e73]:
            - text: Noch kein Konto?
            - link "Jetzt registrieren" [ref=e74] [cursor=pointer]:
              - /url: /signup
      - generic [ref=e75]: © 2026 Orai GmbH · Berlin · v1.4.2
  - region "Notifications alt+T"
  - alert [ref=e76]
```

# Test source

```ts
  1   | /**
  2   |  * Sidebar Visual Regression Baseline — v1.0 — 2026-07-14
  3   |  *
  4   |  * Covers all states defined in GRAAAAAA-12238:
  5   |  *   - Collapsed sidebar (64px icon-only view)
  6   |  *   - Expanded sidebar (hover to expand, all nav items)
  7   |  *   - Active nav item marker (collapsed + expanded)
  8   |  *   - Online-status area (both states)
  9   |  *   - Mandantenauswahl / HierarchyDropdown (expanded)
  10  |  *   - Desktop (1280×800) and Tablet (768×1024) viewports
  11  |  *
  12  |  * SHA reference: 19d2d69d (GRAAAAAA-12222 — sidebar bug fixes board-approved 2026-07-14)
  13  |  *
  14  |  * Run with update flag to regenerate baselines:
  15  |  *   pnpm exec playwright test tests/visual/sidebar-baseline.spec.ts \
  16  |  *     --config=playwright-visual.config.ts --update-snapshots \
  17  |  *     --project=chromium
  18  |  */
  19  | 
  20  | import { expect, test, type Page } from "@playwright/test";
  21  | 
  22  | const TEST_USER = {
  23  |   email: (process.env.VRT_TEST_EMAIL ?? "gf@aivio.test") as string,
  24  |   password: (process.env.VRT_TEST_PASSWORD ?? "AivioDemo2026!") as string,
  25  | };
  26  | 
  27  | const LOGIN_TIMEOUT = 60_000;
  28  | 
  29  | async function login(page: Page) {
  30  |   await page.goto("/login");
  31  |   await page.waitForSelector("input#identifier", { timeout: LOGIN_TIMEOUT });
  32  |   await page.fill("input#identifier", TEST_USER.email);
  33  |   await page.fill('input[type="password"]', TEST_USER.password);
  34  |   await page.click('button[type="submit"]');
> 35  |   await page.waitForURL(/\/(klienten|mandanten|mein-pflegedienst|dashboard)/, {
      |              ^ TimeoutError: page.waitForURL: Timeout 60000ms exceeded.
  36  |     timeout: LOGIN_TIMEOUT,
  37  |   });
  38  |   await page.waitForLoadState("load");
  39  | }
  40  | 
  41  | async function getSidebar(page: Page) {
  42  |   const sidebar = page.locator("aside").first();
  43  |   await expect(sidebar).toBeVisible({ timeout: 15_000 });
  44  |   return sidebar;
  45  | }
  46  | 
  47  | async function expandSidebar(page: Page) {
  48  |   const sidebar = await getSidebar(page);
  49  |   await sidebar.hover();
  50  |   // Wait for the 200ms transition to complete
  51  |   await page.waitForTimeout(350);
  52  |   return sidebar;
  53  | }
  54  | 
  55  | async function collapseSidebar(page: Page) {
  56  |   // Move cursor to main content area, away from sidebar
  57  |   await page.mouse.move(640, 400);
  58  |   await page.waitForTimeout(350);
  59  |   return await getSidebar(page);
  60  | }
  61  | 
  62  | // ---------------------------------------------------------------------------
  63  | // Desktop 1280×800 — collapsed state
  64  | // ---------------------------------------------------------------------------
  65  | test.describe("Sidebar Baseline — Desktop Collapsed", () => {
  66  |   test.use({ viewport: { width: 1280, height: 800 } });
  67  | 
  68  |   test.beforeEach(async ({ page }) => {
  69  |     await login(page);
  70  |     await page.goto("/klienten");
  71  |     await page.waitForLoadState("load");
  72  |     await getSidebar(page);
  73  |     // Ensure sidebar is collapsed (default state)
  74  |     await page.mouse.move(640, 400);
  75  |     await page.waitForTimeout(350);
  76  |   });
  77  | 
  78  |   test("collapsed — full sidebar 64px", async ({ page }) => {
  79  |     const sidebar = await getSidebar(page);
  80  |     const box = await sidebar.boundingBox();
  81  |     // Sanity-check: collapsed width must be 64px (±2px for borders)
  82  |     expect(box?.width).toBeLessThanOrEqual(66);
  83  |     await expect(sidebar).toHaveScreenshot("sidebar-collapsed-full-baseline.png", {
  84  |       maxDiffPixelRatio: 0.05,
  85  |     });
  86  |   });
  87  | 
  88  |   test("collapsed — online-status dot visible", async ({ page }) => {
  89  |     const statusDot = page.locator("aside").first().locator(".w-2.h-2.rounded-full").first();
  90  |     await expect(statusDot).toBeVisible();
  91  |     await expect(statusDot).toHaveScreenshot("sidebar-collapsed-status-dot-baseline.png", {
  92  |       maxDiffPixelRatio: 0.1,
  93  |     });
  94  |   });
  95  | 
  96  |   test("collapsed — active item marker present", async ({ page }) => {
  97  |     // /klienten is the active route — collapsed shows an absolute-positioned left bar
  98  |     const activeMarker = page
  99  |       .locator("aside")
  100 |       .first()
  101 |       .locator('a[aria-current="page"] span.absolute')
  102 |       .first();
  103 |     await expect(activeMarker).toBeVisible();
  104 |     const sidebar = await getSidebar(page);
  105 |     await expect(sidebar).toHaveScreenshot("sidebar-collapsed-active-marker-baseline.png", {
  106 |       maxDiffPixelRatio: 0.05,
  107 |     });
  108 |   });
  109 | });
  110 | 
  111 | // ---------------------------------------------------------------------------
  112 | // Desktop 1280×800 — expanded state
  113 | // ---------------------------------------------------------------------------
  114 | test.describe("Sidebar Baseline — Desktop Expanded", () => {
  115 |   test.use({ viewport: { width: 1280, height: 800 } });
  116 | 
  117 |   test.beforeEach(async ({ page }) => {
  118 |     await login(page);
  119 |     await page.goto("/klienten");
  120 |     await page.waitForLoadState("load");
  121 |     await expandSidebar(page);
  122 |   });
  123 | 
  124 |   test("expanded — full sidebar with all nav items", async ({ page }) => {
  125 |     const sidebar = await getSidebar(page);
  126 |     const box = await sidebar.boundingBox();
  127 |     // Expanded width must be >= 220px
  128 |     expect(box?.width).toBeGreaterThanOrEqual(220);
  129 |     await expect(sidebar).toHaveScreenshot("sidebar-expanded-full-baseline.png", {
  130 |       maxDiffPixelRatio: 0.05,
  131 |     });
  132 |   });
  133 | 
  134 |   test("expanded — nav item labels visible", async ({ page }) => {
  135 |     const navLinks = page.locator("aside").first().locator("nav a");
```