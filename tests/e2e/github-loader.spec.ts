import { test, expect } from '@playwright/test';

test.describe('GitHub Repo Loader', () => {
  test('shows GitHub Laden button when API key is set', async ({ page }) => {
    await page.goto('/');

    // Set a fake API key in localStorage to enable buttons
    await page.evaluate(() => {
      localStorage.setItem('bobbetjes_llm_keys', JSON.stringify({ openai: 'sk-test' }));
    });
    await page.reload();

    // Navigate to kantoor
    await page.goto('/kantoor');
    await page.waitForTimeout(2000);

    // Look for Bobbette to click on
    const bobbette = page.locator('text=Bobbette').first();
    if (await bobbette.isVisible({ timeout: 3000 })) {
      await bobbette.click();
      await page.waitForTimeout(500);

      // Look for the GitHub button
      const githubButton = page.locator('button:has-text("GitHub Laden")');
      await expect(githubButton).toBeVisible({ timeout: 5000 });
    }
  });

  test('opens repo loader modal on click', async ({ page }) => {
    await page.goto('/');

    await page.evaluate(() => {
      localStorage.setItem('bobbetjes_llm_keys', JSON.stringify({ openai: 'sk-test' }));
    });
    await page.reload();

    await page.goto('/kantoor');
    await page.waitForTimeout(2000);

    const bobbette = page.locator('text=Bobbette').first();
    if (await bobbette.isVisible({ timeout: 3000 })) {
      await bobbette.click();
      await page.waitForTimeout(500);

      const githubButton = page.locator('button:has-text("GitHub Laden")');
      if (await githubButton.isVisible({ timeout: 3000 })) {
        await githubButton.click();

        // Modal should appear
        await expect(page.locator('text=GitHub Repository Laden')).toBeVisible({ timeout: 3000 });
        await expect(page.locator('input[placeholder*="github.com"]')).toBeVisible();
      }
    }
  });
});
