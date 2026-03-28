/**
 * Extended Metrics Module
 *
 * Provides specialized metric collectors for various application components:
 * - Rate limiting
 * - Database operations
 * - Business operations
 * - Queue/messaging processing
 *
 * @module @boilerplate/shared-backend/observability/metrics
 *
 * @example
 * ```typescript
 * import {
 *   initializeRateLimitMetrics,
 *   initializeDatabaseMetrics,
 *   initializeBusinessMetrics,
 *   initializeQueueMetrics,
 *   getRateLimitMetrics,
 *   getDatabaseMetrics,
 *   getBusinessMetrics,
 *   getQueueMetrics,
 * } from '@boilerplate/shared-backend/observability/metrics';
 *
 * // Initialize all metrics (typically in app startup)
 * const rateLimitMetrics = initializeRateLimitMetrics();
 * const dbMetrics = initializeDatabaseMetrics();
 * const businessMetrics = initializeBusinessMetrics();
 * const queueMetrics = initializeQueueMetrics();
 *
 * // Use in your code
 * businessMetrics.recordLoginAttempt('success', 'password');
 * await dbMetrics.withMetrics('SELECT', 'users', async () => {
 *   return db.query('SELECT * FROM users WHERE id = ?', [id]);
 * });
 * ```
 */

// Rate Limit Metrics
export {
  RateLimitMetrics,
  initializeRateLimitMetrics,
  getRateLimitMetrics,
  RATE_LIMIT_RESPONSE_BODY,
} from './rate-limit.metrics';
export type { RateLimitMetricsConfig } from './rate-limit.metrics';

// Database Metrics
export {
  DatabaseMetrics,
  initializeDatabaseMetrics,
  getDatabaseMetrics,
  createTypeORMQueryLogger,
  createMongooseMetricsPlugin,
} from './database.metrics';
export type { DatabaseMetricsConfig, TypeORMQueryEvent } from './database.metrics';

// Business Metrics
export { BusinessMetrics, initializeBusinessMetrics, getBusinessMetrics } from './business.metrics';
export type { BusinessMetricsConfig } from './business.metrics';

// Queue Metrics
export {
  QueueMetrics,
  initializeQueueMetrics,
  getQueueMetrics,
  createKafkaMetricsCollector,
  createRabbitMQMetricsCollector,
  attachBullMetrics,
} from './queue.metrics';
export type { QueueMetricsConfig } from './queue.metrics';

// ============ Convenience Initializer ============

import { initializeRateLimitMetrics, RateLimitMetrics } from './rate-limit.metrics';
import { initializeDatabaseMetrics, DatabaseMetrics } from './database.metrics';
import { initializeBusinessMetrics, BusinessMetrics } from './business.metrics';
import { initializeQueueMetrics, QueueMetrics } from './queue.metrics';
import { Metrics } from '../metrics';

export interface AllMetricsConfig {
  metrics: Metrics;
  enableRateLimit?: boolean;
  enableDatabase?: boolean;
  enableBusiness?: boolean;
  enableQueue?: boolean;
}

export interface AllMetrics {
  rateLimit?: RateLimitMetrics;
  database?: DatabaseMetrics;
  business?: BusinessMetrics;
  queue?: QueueMetrics;
}

/**
 * Initialize all extended metrics at once
 *
 * @example
 * ```typescript
 * import { initializeMetrics, initializeAllExtendedMetrics } from '@boilerplate/shared-backend';
 *
 * const metrics = initializeMetrics({ serviceName: 'api-service' });
 * const extendedMetrics = initializeAllExtendedMetrics({
 *   metrics,
 *   enableRateLimit: true,
 *   enableDatabase: true,
 *   enableBusiness: true,
 *   enableQueue: true,
 * });
 * ```
 */
export const initializeAllExtendedMetrics = (config: AllMetricsConfig): AllMetrics => {
  const result: AllMetrics = {};

  if (config.enableRateLimit !== false) {
    result.rateLimit = initializeRateLimitMetrics({ metrics: config.metrics });
  }

  if (config.enableDatabase !== false) {
    result.database = initializeDatabaseMetrics({ metrics: config.metrics });
  }

  if (config.enableBusiness !== false) {
    result.business = initializeBusinessMetrics({ metrics: config.metrics });
  }

  if (config.enableQueue !== false) {
    result.queue = initializeQueueMetrics({ metrics: config.metrics });
  }

  return result;
};
