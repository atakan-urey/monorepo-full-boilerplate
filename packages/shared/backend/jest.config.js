/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: {
    '^.+\\.(t|j)sx?$': [
      '@swc/jest',
      {
        jsc: {
          parser: {
            syntax: 'typescript',
            tsx: false,
            decorators: true,
          },
          transform: {
            decoratorMetadata: true,
          },
          target: 'es2022',
        },
        module: {
          type: 'commonjs',
        },
      },
    ],
  },
  moduleNameMapper: {
    '^@boilerplate/types(.*)$': '<rootDir>/../types/src$1',
    '^@boilerplate/shared-utils(.*)$': '<rootDir>/../utils/src$1',
    '^@boilerplate/shared-validation(.*)$': '<rootDir>/../validation/src$1',
  },
  // Don't transform node_modules
  transformIgnorePatterns: ['/node_modules/'],
  // Only collect coverage from AI module for now
  // Exclude files that require external connections (tested in integration tests)
  collectCoverageFrom: [
    'src/ai/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    // Exclude integration-only files (require Redis, MongoDB, PostgreSQL)
    '!src/ai/memory/redis-memory.service.ts',
    '!src/ai/vector/mongodb-atlas.store.ts',
    '!src/ai/vector/pgvector.store.ts',
  ],
  // Coverage thresholds for unit-testable code
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 90,
      lines: 90,
      statements: 90,
    },
  },
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  testTimeout: 30000,
  verbose: true,
  // Reduce memory usage
  maxWorkers: 1,
  workerIdleMemoryLimit: '512MB',
};
