/**
 * Playwright Global Setup
 *
 * Runs once before all tests
 */

import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting E2E test setup...\n');

  const { baseURL } = config.projects[0].use;

  // Wait for server to be ready
  const browser = await chromium.launch();
  const page = await browser.newPage();

  let retries = 0;
  const maxRetries = 30;

  while (retries < maxRetries) {
    try {
      await page.goto(baseURL || 'http://localhost:3000', { timeout: 5000 });
      console.log(`✅ Server is ready at ${baseURL}`);
      break;
    } catch {
      retries++;
      if (retries === maxRetries) {
        throw new Error(`Server not ready after ${maxRetries} attempts`);
      }
      console.log(`⏳ Waiting for server... (${retries}/${maxRetries})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  // Optional: Set up authentication state
  // await setupAuth(page);

  // Optional: Create test data via API
  // await createTestData();

  await browser.close();
  console.log('\n✨ E2E setup complete\n');
}

export default globalSetup;

/**
 * Example: Set up authentication and save state
 */
// async function setupAuth(page: Page) {
//   await page.goto('/login');
//   await page.fill('[name="email"]', 'test@example.com');
//   await page.fill('[name="password"]', 'password');
//   await page.click('button[type="submit"]');
//   await page.waitForURL('/dashboard');
//
//   // Save authentication state
//   await page.context().storageState({ path: 'playwright/.auth/user.json' });
// }
