import { test, expect } from '@playwright/test';

test.describe('Projecten Overview', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin to get past REQUIRE_LOGIN guard
    const loginRes = await page.request.post('/api/auth/login', {
      data: {
        email: process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com',
        password: process.env.E2E_ADMIN_PASSWORD ?? '',
      },
    });

    if (loginRes.ok()) {
      const { token } = await loginRes.json();
      await page.goto('/kantoor');
      await page.evaluate((t) => {
        localStorage.removeItem('bobbetjes_game_state');
        localStorage.setItem('bobbetjes_token', t);
        localStorage.setItem('bobbetjes_auth_mode', 'logged_in');
      }, token);
      await page.reload();
    } else {
      // Fallback: guest mode (REQUIRE_LOGIN=false)
      await page.goto('/');
      await page.evaluate(() => {
        localStorage.clear();
      });
      await page.goto('/kantoor');
    }

    await page.waitForLoadState('networkidle');
  });

  test('shows project overview when entering kantoor with no active project', async ({ page }) => {
    // Should see the Projecten header
    await expect(page.locator('h1:has-text("Projecten")')).toBeVisible({ timeout: 15000 });

    // Should see action buttons
    await expect(page.locator('button:has-text("Nieuw Project")')).toBeVisible();
    await expect(page.locator('button:has-text("Nieuwe Taak")')).toBeVisible();

    // Nieuwe Taak should be disabled (no project selected)
    const nieuweTaakBtn = page.locator('button:has-text("Nieuwe Taak")');
    await expect(nieuweTaakBtn).toBeDisabled();
  });

  test('shows empty state message when no projects exist', async ({ page }) => {
    await expect(page.locator('text=Nog geen projecten')).toBeVisible({ timeout: 15000 });
  });
});
