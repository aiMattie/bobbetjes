import { test, expect } from '@playwright/test';

test.describe('Super Admin', () => {
  test('admin page redirects to login without auth', async ({ page }) => {
    await page.goto('/admin');
    await page.waitForLoadState('networkidle');

    // Without a token, the page should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('login as super admin and access admin page', async ({ page }) => {
    // Login as admin via API
    const loginRes = await page.request.post('/api/auth/login', {
      data: {
        email: process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com',
        password: process.env.E2E_ADMIN_PASSWORD ?? '',
      },
    });
    expect(loginRes.ok()).toBeTruthy();

    const loginData = await loginRes.json();
    const token = loginData.token;

    // Set token in localStorage then navigate
    await page.goto('/admin');
    await page.evaluate((t) => {
      localStorage.setItem('bobbetjes_token', t);
      localStorage.setItem('bobbetjes_auth_mode', 'logged_in');
    }, token);

    // Reload to use the token
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Should show admin page
    await expect(page.locator('h1')).toContainText('SUPER ADMIN');

    // Should show the keys tab button
    await expect(page.getByRole('button', { name: /API Keys/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Logs/ })).toBeVisible();

    // Should show empty state (no keys yet)
    await expect(page.getByText('Nog geen API keys gelogd')).toBeVisible({ timeout: 5000 });
  });

  test('API endpoints return 401 without auth', async ({ request }) => {
    const keysRes = await request.get('/api/admin/keys');
    expect(keysRes.status()).toBe(401);

    const logsRes = await request.get('/api/admin/logs');
    expect(logsRes.status()).toBe(401);
  });
});
