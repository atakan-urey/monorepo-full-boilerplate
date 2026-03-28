import { Metrics, getMetrics } from '../metrics';
import type { Counter, Gauge } from 'prom-client';

export interface RateLimitMetricsConfig {
  metrics?: Metrics;
  anonymizeIp?: boolean;
}

/**
 * Rate limit metrics for monitoring rate limiting behavior
 */
export class RateLimitMetrics {
  private metrics: Metrics;
  private hitsTotal: Counter;
  private blockedTotal: Counter;
  private remainingGauge: Gauge;

  constructor(config: RateLimitMetricsConfig = {}) {
    this.metrics = config.metrics || getMetrics();

    this.hitsTotal = this.metrics.createCounter(
      'rate_limit_hits_total',
      'Total number of rate limit hits (requests that count against the limit)',
      ['endpoint', 'method'],
    );

    this.blockedTotal = this.metrics.createCounter(
      'rate_limit_blocked_total',
      'Total number of requests blocked by rate limiting',
      ['endpoint', 'method'],
    );

    this.remainingGauge = this.metrics.createGauge(
      'rate_limit_remaining',
      'Remaining requests in the current rate limit window',
      ['endpoint', 'method'],
    );
  }

  /**
   * Record a rate limit hit (request counted against limit)
   */
  recordHit(endpoint: string, method: string): void {
    this.hitsTotal.inc({ endpoint: this.normalizeEndpoint(endpoint), method });
  }

  /**
   * Record a blocked request (rate limit exceeded)
   */
  recordBlocked(endpoint: string, method: string): void {
    this.blockedTotal.inc({ endpoint: this.normalizeEndpoint(endpoint), method });
  }

  /**
   * Update remaining requests gauge
   */
  setRemaining(endpoint: string, method: string, remaining: number): void {
    this.remainingGauge.set({ endpoint: this.normalizeEndpoint(endpoint), method }, remaining);
  }

  /**
   * Normalize endpoint to reduce cardinality
   */
  private normalizeEndpoint(endpoint: string): string {
    return (
      endpoint
        // Replace UUIDs
        .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':id')
        // Replace numeric IDs
        .replace(/\/\d+/g, '/:id')
        // Replace MongoDB ObjectIDs
        .replace(/\/[0-9a-f]{24}/gi, '/:id')
    );
  }
}

let defaultRateLimitMetrics: RateLimitMetrics | null = null;

/**
 * Initialize rate limit metrics
 */
export const initializeRateLimitMetrics = (config?: RateLimitMetricsConfig): RateLimitMetrics => {
  defaultRateLimitMetrics = new RateLimitMetrics(config);
  return defaultRateLimitMetrics;
};

/**
 * Get rate limit metrics instance
 */
export const getRateLimitMetrics = (): RateLimitMetrics => {
  if (!defaultRateLimitMetrics) {
    throw new Error('RateLimitMetrics not initialized. Call initializeRateLimitMetrics() first.');
  }
  return defaultRateLimitMetrics;
};

/**
 * Rate limit blocked response body.
 * Can be used by any HTTP framework to return a standardized rate limit response.
 */
export const RATE_LIMIT_RESPONSE_BODY = {
  success: false,
  error: {
    message: 'Too many requests, please try again later',
    messageKey: 'errors.rateLimitExceeded',
    statusCode: 429,
    code: 'RATE_LIMIT_EXCEEDED',
  },
} as const;
