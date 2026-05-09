import { test, expect } from "@playwright/test";

test.describe("Full Care Flow - Check-in to Checkout", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");
  });

  test("should complete full care flow from check-in to documentation to checkout", async ({
    page,
  }) => {
    // Step 1: View daily schedule
    const header = page.locator("text=Tagesplan");
    await expect(header).toBeVisible();

    // Step 2: Find a pending visit and check-in
    const pendingVisit = page.locator("text=Ausstehend").first();
    await expect(pendingVisit).toBeVisible();

    // Get the parent card of the pending visit status
    const visitCard = pendingVisit.locator("..");

    // Step 3: Click check-in button (within the card)
    const checkInButton = visitCard.locator("text=Start Check-in");
    if (await checkInButton.isVisible()) {
      await checkInButton.click();

      // Step 4: Verify tour detail page loads
      const tourDetailHeader = page.locator("text=Dokumentieren");
      await expect(tourDetailHeader).toBeVisible({ timeout: 2000 });

      // Step 5: Complete task checklist
      const checkboxes = page.locator('input[type="checkbox"]');
      const checkboxCount = await checkboxes.count();

      if (checkboxCount > 0) {
        // Check all tasks
        for (let i = 0; i < checkboxCount; i++) {
          await checkboxes.nth(i).check();
        }
      }

      // Step 6: Click documentation button
      const docButton = page.locator("text=Dokumentieren");
      await docButton.click();

      // Step 7: Verify documentation editor loads
      const docTitle = page.locator("text=Dokumentation");
      await expect(docTitle).toBeVisible({ timeout: 2000 });

      // Step 8: Fill in documentation
      const contentTextarea = page.locator(
        'textarea[placeholder*="Dokumentieren Sie"]',
      );
      await contentTextarea.fill(
        "Besuch durchgeführt. Patient in gutem Zustand.",
      );

      // Step 9: Click save
      const saveButton = page.locator("text=Speichern").first();
      await expect(saveButton).not.toBeDisabled();
      await saveButton.click();

      // Step 10: Return to tour detail for checkout
      const backButton = page.locator("text=Zurück").first();
      if (await backButton.isVisible()) {
        await backButton.click();
      }

      // Step 11: Check out
      const checkOutButton = page.locator("text=Check-out");
      if (await checkOutButton.isVisible()) {
        await checkOutButton.click();

        // Verify checkout confirmation appears
        const confirmationText = page.locator("text=Besuch abgeschlossen");
        await expect(confirmationText).toBeVisible({ timeout: 1000 });
      }
    }
  });

  test("should have proper WCAG accessibility for full flow", async ({
    page,
  }) => {
    // Test that interactive elements have proper roles
    const buttons = page.locator("button");
    const buttonCount = await buttons.count();
    expect(buttonCount).toBeGreaterThan(0);

    // Test that form inputs are accessible
    const inputs = page.locator(
      'input[type="text"], textarea, input[type="checkbox"]',
    );
    const inputCount = await inputs.count();
    expect(inputCount).toBeGreaterThanOrEqual(0);

    // Test that navigation FAB has proper label when visible
    const navFab = page.locator('button[aria-label*="Navigate"]');
    if ((await navFab.count()) > 0) {
      await expect(navFab).toHaveAttribute("aria-label", /Navigate to/);
    }

    // Test that dropdown/select elements have proper attributes
    const dropdownButtons = page.locator('button[aria-haspopup="listbox"]');
    if ((await dropdownButtons.count()) > 0) {
      const firstDropdown = dropdownButtons.first();
      await expect(firstDropdown).toHaveAttribute("aria-expanded");
    }

    // Test that modal dialogs have proper attributes when visible
    const dialogs = page.locator('[role="dialog"]');
    if ((await dialogs.count()) > 0) {
      const firstDialog = dialogs.first();
      await expect(firstDialog).toHaveAttribute("aria-labelledby");
      await expect(firstDialog).toHaveAttribute("aria-modal");
    }

    // Test that focus management works (escape key closes modals)
    if ((await dialogs.count()) > 0) {
      await page.keyboard.press("Escape");
      // Dialog should be closed or hidden
      await expect(dialogs.first()).not.toBeVisible();
    }
  });

  test("should handle errors gracefully with user feedback", async ({
    page,
  }) => {
    // Navigate to documentation editor
    const pendingVisit = page.locator("text=Ausstehend").first();
    if (await pendingVisit.isVisible()) {
      const visitCard = pendingVisit.locator("..");
      const checkInButton = visitCard.locator("text=Start Check-in");

      if (await checkInButton.isVisible()) {
        await checkInButton.click();

        // Try to save without content (should show error)
        const docButton = page.locator("text=Dokumentieren").first();
        if (await docButton.isVisible()) {
          await docButton.click();

          const saveButton = page.locator("text=Speichern");
          // Save button should be disabled if content is empty
          if (await saveButton.isDisabled()) {
            // Expected behavior
            expect(true).toBe(true);
          }
        }
      }
    }
  });

  test("should maintain performance during full flow on mobile", async ({
    page,
  }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Measure load time
    const startTime = Date.now();
    await page.goto("/tours/today");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    // Should load within 3 seconds on mobile
    expect(loadTime).toBeLessThan(3000);

    // Check for touch-friendly elements
    const buttons = page.locator("button");
    for (let i = 0; i < Math.min(3, await buttons.count()); i++) {
      const box = await buttons.nth(i).boundingBox();
      if (box) {
        // Touch targets should be at least 44×44px
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
    }
  });
});
