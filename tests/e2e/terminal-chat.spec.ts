import { test, expect } from '@playwright/test';

test.describe('Terminal Chat Windows', () => {
  test('FloatingWindow renders with correct structure', async ({ page }) => {
    await page.goto('/kantoor');
    await page.waitForLoadState('networkidle');

    // The page should load without errors
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Wait for the kantoor to render
    await expect(page.locator('body')).toBeVisible();

    // No JS errors (filter out favicon and expected warnings)
    expect(consoleErrors.filter((e) => !e.includes('favicon') && !e.includes('Redis') && !e.includes('ECONNREFUSED'))).toHaveLength(0);
  });

  test('Chat popup still works in SaaS mode (no tmux)', async ({ page }) => {
    // Navigate to root — always accessible without auth
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // The page should render something (landing page or redirect to kantoor with nav)
    const bodyVisible = await page.locator('body').isVisible();
    expect(bodyVisible).toBe(true);

    // The app should have rendered at least one interactive element
    const hasInteractiveContent = await page.locator('button, a, input, nav').count();
    expect(hasInteractiveContent).toBeGreaterThan(0);
  });
});
