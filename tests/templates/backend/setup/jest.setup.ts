/**
 * Jest Setup - Unit Tests
 *
 * Runs before each test file
 */

// Increase timeout for async operations
jest.setTimeout(10000);

// Mock console.error and console.warn to reduce noise in tests
// Comment out if you need to see these logs
// global.console.error = jest.fn();
// global.console.warn = jest.fn();

// Global test utilities
beforeAll(() => {
  // Setup that runs once before all tests
});

afterAll(() => {
  // Cleanup that runs once after all tests
});

beforeEach(() => {
  // Reset any per-test state
  jest.clearAllMocks();
});

afterEach(() => {
  // Cleanup after each test
});
