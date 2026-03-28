/**
 * Jest Integration Setup
 *
 * Runs before each integration test file
 */

// Increase timeout for container operations
jest.setTimeout(60000);

// Environment variables for test containers
// These are set by global-setup.ts
beforeAll(async () => {
  // Wait for containers to be ready
  // The global setup ensures containers are running
});

afterAll(async () => {
  // Clean up any test data
});

beforeEach(async () => {
  // Reset database state before each test
  // You might want to truncate tables here
});

afterEach(async () => {
  // Clean up after each test
  jest.clearAllMocks();
});
