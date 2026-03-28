import { test, expect } from './fixtures/test-fixtures';

/**
 * Example E2E Test
 *
 * Minimal template - customize for your app.
 * For interactive testing, use Playwright MCP plugin instead.
 */

test.describe('Example', () => {
  test('should load homepage', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/./);
  });

  test('should navigate to login', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });
});

test.describe('Authenticated', () => {
  test('should access dashboard', async ({ authenticatedPage }) => {
    await expect(authenticatedPage).toHaveURL(/dashboard/);
  });
});
