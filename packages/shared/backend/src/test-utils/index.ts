/**
 * Test Utilities for Backend Services
 *
 * Common test helpers and utilities used across all backend microservices.
 *
 * @example
 * ```typescript
 * // Import testcontainers
 * import { setupPostgres, setupRedis } from '@boilerplate/shared-backend/test-utils';
 *
 * // Import test environment
 * import { setupTestEnv, waitFor, delay } from '@boilerplate/shared-backend/test-utils';
 * ```
 */

// Setup utilities
export * from './setup';

// Testcontainers
export * from './testcontainers';
