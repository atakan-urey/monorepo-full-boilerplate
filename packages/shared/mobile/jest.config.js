/**
 * Jest Configuration - Mobile Package
 *
 * Tests pure utility functions without requiring React Native runtime.
 * React Native components and hooks should be tested in integration tests.
 */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',

  // Test patterns
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],

  // Ignore
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],

  // Transform
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.json',
      },
    ],
  },

  // Module mocks for React Native
  moduleNameMapper: {
    '^react-native$': '<rootDir>/src/__tests__/__mocks__/react-native.ts',
    '^react-native-reanimated$': '<rootDir>/src/__tests__/__mocks__/react-native-reanimated.ts',
  },

  // Coverage
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/index.{ts,tsx}',
    '!src/__tests__/__mocks__/**',
    // Exclude files that need React Native runtime
    '!src/query/**',
    '!src/notifications/**',
    '!src/forms/**',
    '!src/animations/animated-components.tsx',
    '!src/animations/hooks.ts',
    // Exclude files that need network/i18n infrastructure
    '!src/lib/axios.ts',
    '!src/lib/i18n.ts',
  ],

  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },

  // Mocks
  clearMocks: true,
  resetMocks: true,

  // Timeouts
  testTimeout: 10000,

  // Verbose
  verbose: true,
};
