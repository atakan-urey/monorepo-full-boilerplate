/**
 * Observability Module
 * Provides logging, metrics, health check, and alerting functionality
 *
 * @module @boilerplate/shared-backend/observability
 *
 * @example
 * ```typescript
 * import {
 *   Logger,
 *   Metrics,
 *   initializeMetrics,
 *   HealthStatus,
 *   // Extended metrics
 *   initializeAllExtendedMetrics,
 *   getBusinessMetrics,
 *   getDatabaseMetrics,
 *   // Alerts
 *   sendTelegramAlert,
 * } from '@boilerplate/shared-backend/observability';
 *
 * // Initialize logger
 * const logger = new Logger({ service: 'my-service' });
 *
 * // Initialize metrics
 * const metrics = initializeMetrics({ serviceName: 'my-service' });
 *
 * // Initialize extended metrics
 * const extendedMetrics = initializeAllExtendedMetrics({ metrics });
 * ```
 */

// Logger
export * from './logger';

// Metrics (core)
export * from './metrics';

// Extended Metrics (rate-limit, database, business, queue)
export * from './metrics/index';

// Health checks
export * from './health-check';

// Alerts (Telegram, etc.)
export * from './alerts';
