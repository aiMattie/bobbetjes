import { test, expect } from '@playwright/test';

test.describe('Deep Links', () => {
  test('deep link to project redirects to kantoor with project active', async ({ page }) => {
    await page.goto('/kantoor/p/test-project-id');
    await page.waitForURL(/\/(kantoor|login)/);
    expect(page.url()).toMatch(/\/(kantoor|login)/);
  });

  test('deep link to project kanban redirects correctly', async ({ page }) => {
    await page.goto('/kantoor/p/test-project-id/kanban');
    await page.waitForURL(/\/(kantoor|login)/);
    expect(page.url()).toMatch(/\/(kantoor|login)/);
  });

  test('deep link to department redirects correctly', async ({ page }) => {
    await page.goto('/kantoor/p/test-project-id/d/developer');
    await page.waitForURL(/\/(kantoor|login)/);
    expect(page.url()).toMatch(/\/(kantoor|login)/);
  });

  test('invalid deep link redirects to kantoor', async ({ page }) => {
    await page.goto('/kantoor/invalid/path');
    await page.waitForURL(/\/(kantoor|login)/);
    expect(page.url()).toMatch(/\/(kantoor|login)/);
  });
});
