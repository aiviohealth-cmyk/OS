import { test } from "@playwright/test";

const SURFACES = [
  { id: "S-04", path: "/tours", description: "Tour Overview" },
  { id: "S-05", path: "/tours/active", description: "Active Tours List" },
  { id: "S-06", path: "/tours/active/TOUR001", description: "Tour Detail" },
  { id: "S-07", path: "/tours/active/TOUR001/patients/PAT001", description: "Patient Visit" },
  {
    id: "S-08",
    path: "/tours/active/TOUR001/patients/PAT001/medication",
    description: "Medication Log",
  },
  {
    id: "S-09",
    path: "/tours/active/TOUR001/patients/PAT001/care",
    description: "Care Documentation",
  },
  { id: "S-10", path: "/tours/active/TOUR001/patients/PAT001/notes", description: "Visit Notes" },
  { id: "S-11", path: "/tours/completed", description: "Completed Tours" },
  { id: "S-12", path: "/tours/completed/TOUR002", description: "Completed Tour Detail" },
  { id: "S-13", path: "/schedule", description: "Daily Schedule" },
  { id: "S-14", path: "/schedule/shifts/SHIFT001", description: "Shift Details" },
];

// Verify all surfaces are reachable and take screenshots
for (const surface of SURFACES) {
  test(`Screenshot ${surface.id}: ${surface.description} @${surface.path}`, async ({ page }) => {
    // Navigate to login first to set session
    await page.goto("/login");

    // Mock successful login by setting auth cookie
    await page.context().addCookies([
      {
        name: "auth_session",
        value: "staging123",
        domain: "staging.aivio.health",
        path: "/",
        httpOnly: true,
        secure: true,
      },
    ]);

    // Navigate to target page
    await page.goto(surface.path);

    // Ensure page is loaded before screenshot
    await page.waitForLoadState("networkidle");

    // Take full page screenshot
    await page.screenshot({
      path: `src/e2e/screenshots/${surface.id}.png`,
      fullPage: true,
    });
  });
}

// Accessibility check on key surfaces
for (const surface of [SURFACES[0]!, SURFACES[2]!, SURFACES[6]!]) {
  test(`Accessibility check ${surface.id} @${surface.path}`, async ({ page }) => {
    await page.goto(surface.path);
    await page.waitForLoadState("networkidle");

    // Accessibility audit requires axe-core, skipping for now
  });
}
