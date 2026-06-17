import { expect, test } from "@playwright/test";

test.describe("Unterbrechungen Sub-Tab - Empty State", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/klienten/1");
    await page.waitForLoadState("networkidle");
  });

  test("should display Unterbrechungen section in empty state", async ({ page }) => {
    // Navigate to Stammdaten tab (already active by default)
    const stammdatenTab = page
      .locator('button:has-text("Stammdaten"), [role="tab"]:has-text("Stammdaten")')
      .first();
    await expect(stammdatenTab).toBeVisible();

    // Find the Unterbrechungen accordion section
    const unterbrechungenHeader = page.locator('h3:has-text("Unterbrechungen")');
    await expect(unterbrechungenHeader).toBeVisible();

    // Check for empty state container with data-empty-state-type attribute
    const emptyStateContainer = page.locator('[data-empty-state-type="empty-list"]');
    await expect(emptyStateContainer).toBeVisible();

    // Verify empty state title is visible
    const emptyStateTitle = page.locator("text=Noch keine Unterbrechungen erfasst");
    await expect(emptyStateTitle).toBeVisible();

    // Verify empty state description is visible
    const emptyStateDescription = page.locator("text=Füge die erste Unterbrechung hinzu");
    await expect(emptyStateDescription).toBeVisible();

    // Verify the add button is visible
    const addButton = page
      .locator('button:has-text("+ Unterbrechung"), button:has-text("Unterbrechung")')
      .first();
    await expect(addButton).toBeVisible();
  });

  test("should have proper accessibility attributes in empty state", async ({ page }) => {
    // Navigate to Stammdaten tab (already active by default)
    const stammdatenTab = page
      .locator('button:has-text("Stammdaten"), [role="tab"]:has-text("Stammdaten")')
      .first();
    await expect(stammdatenTab).toBeVisible();

    // Find the Unterbrechungen accordion section
    const unterbrechungenHeader = page.locator('h3:has-text("Unterbrechungen")');
    await expect(unterbrechungenHeader).toBeVisible();

    // Check that empty state container is accessible
    const emptyStateContainer = page.locator('[data-empty-state-type="empty-list"]');
    await expect(emptyStateContainer).toBeVisible();

    // Check that the add button has proper button role
    const addButton = page
      .locator('button:has-text("+ Unterbrechung"), button:has-text("Unterbrechung")')
      .first();
    await expect(addButton).toHaveAttribute("type");

    // Test touch target size on mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    const addBox = await addButton.boundingBox();
    if (addBox) {
      expect(addBox.height).toBeGreaterThanOrEqual(44);
      expect(addBox.width).toBeGreaterThanOrEqual(44);
    }
  });

  test("should load within 3 seconds on mobile", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Measure load time
    const startTime = Date.now();
    await page.goto("/klienten/1");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    // Should load within 3 seconds on mobile
    expect(loadTime).toBeLessThan(3000);

    // Navigate to Stammdaten tab (already active by default)
    const stammdatenTab = page
      .locator('button:has-text("Stammdaten"), [role="tab"]:has-text("Stammdaten")')
      .first();
    await expect(stammdatenTab).toBeVisible();

    // Find the Unterbrechungen accordion section
    const unterbrechungenHeader = page.locator('h3:has-text("Unterbrechungen")');
    await expect(unterbrechungenHeader).toBeVisible();

    // Verify section is visible
    const emptyStateContainer = page.locator('[data-empty-state-type="empty-list"]');
    await expect(emptyStateContainer).toBeVisible();
  });
});
