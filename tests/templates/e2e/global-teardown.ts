/**
 * Playwright Global Teardown
 *
 * Runs once after all tests
 */

import { FullConfig } from '@playwright/test';

async function globalTeardown(config: FullConfig) {
  console.log('\n🧹 Cleaning up E2E tests...\n');

  // Optional: Clean up test data
  // await cleanupTestData();

  // Optional: Reset database
  // await resetDatabase();

  console.log('✨ E2E cleanup complete\n');
}

export default globalTeardown;
