/**
 * Jest Configuration - Integration Tests
 *
 * Uses Testcontainers for real database instances
 * Run with: npm run test:integration
 */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',

  // Root directory
  roots: ['<rootDir>/src'],

  // Only run integration tests
  testMatch: ['**/__tests__/**/*.integration.test.ts', '**/?(*.)+(integration).test.ts'],

  // Ignore unit tests
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '\\.unit\\.test\\.ts$', '\\.spec\\.ts$'],

  // Module path aliases
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  // Setup files
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup/jest.integration.setup.ts'],

  // Global setup/teardown for testcontainers
  globalSetup: '<rootDir>/src/__tests__/setup/global-setup.ts',
  globalTeardown: '<rootDir>/src/__tests__/setup/global-teardown.ts',

  // Transform TypeScript
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.json',
        isolatedModules: true,
      },
    ],
  },

  // Coverage (usually lower for integration tests)
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/**/*.spec.ts',
    '!src/**/__tests__/**',
  ],

  // Coverage thresholds for integration tests
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },

  // Longer timeout for container startup
  testTimeout: 60000,

  // Clear mocks
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,

  // Verbose output
  verbose: true,

  // Run tests serially (important for shared containers)
  maxWorkers: 1,

  // Detect open handles (useful for debugging)
  detectOpenHandles: true,
  forceExit: true,
};
