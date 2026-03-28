import { test as base, expect, Page } from '@playwright/test';

/**
 * E2E Test Fixtures
 *
 * Extend base test with custom fixtures.
 * Customize login flow for your app.
 */

interface AuthFixtures {
  authenticatedPage: Page;
}

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    // TODO: Customize login flow for your app
    await page.goto('/login');
    await page.fill('[name="email"]', 'user@example.com');
    await page.fill('[name="password"]', 'password');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');

    await use(page);
    await context.close();
  },
});

export { expect };

// Utility: Mock API response
export async function mockAPI(
  page: Page,
  urlPattern: string | RegExp,
  response: { status?: number; body: unknown },
) {
  await page.route(urlPattern, (route) => {
    route.fulfill({
      status: response.status || 200,
      contentType: 'application/json',
      body: JSON.stringify(response.body),
    });
  });
}
