/**
 * BullMQ Configuration
 *
 * Redis connection configuration for BullMQ queues and workers.
 *
 * @example
 * ```typescript
 * import { createQueueConnection, getDefaultQueueOptions } from '@boilerplate/shared-backend/queue';
 *
 * const connection = createQueueConnection({
 *   host: 'localhost',
 *   port: 6379,
 * });
 *
 * const queueOptions = getDefaultQueueOptions();
 * ```
 */

import type { RedisConnectionConfig, JobOptions, RetryStrategy } from '@boilerplate/types';

// ============================================
// Types
// ============================================

/**
 * BullMQ connection options
 */
export interface BullMQConnectionOptions {
  host: string;
  port: number;
  password?: string;
  db?: number;
  tls?: {
    rejectUnauthorized?: boolean;
  };
  maxRetriesPerRequest?: null;
  enableReadyCheck?: boolean;
  lazyConnect?: boolean;
}

/**
 * Queue options with BullMQ defaults
 */
export interface BullMQQueueOptions {
  defaultJobOptions?: JobOptions;
  prefix?: string;
  sharedConnection?: boolean;
}

// ============================================
// Connection Factory
// ============================================

/**
 * Create BullMQ-compatible connection options
 */
export function createQueueConnection(
  config: RedisConnectionConfig | string,
): BullMQConnectionOptions {
  if (typeof config === 'string') {
    // Parse connection string
    const url = new URL(config);
    const password = url.password || undefined;
    return {
      host: url.hostname,
      port: parseInt(url.port, 10) || 6379,
      ...(password !== undefined && { password }),
      db: url.pathname ? parseInt(url.pathname.slice(1), 10) : 0,
      maxRetriesPerRequest: null, // Required for BullMQ
      enableReadyCheck: false,
    };
  }

  return {
    host: config.host,
    port: config.port,
    ...(config.password !== undefined && { password: config.password }),
    db: config.db ?? 0,
    ...(config.tls && { tls: { rejectUnauthorized: false } }),
    maxRetriesPerRequest: null, // Required for BullMQ
    enableReadyCheck: false,
  };
}

/**
 * Create connection from environment variables
 */
export function createConnectionFromEnv(): BullMQConnectionOptions {
  const redisUrl = process.env['REDIS_URL'];
  if (redisUrl) {
    return createQueueConnection(redisUrl);
  }

  const password = process.env['REDIS_PASSWORD'];
  return {
    host: process.env['REDIS_HOST'] || 'localhost',
    port: parseInt(process.env['REDIS_PORT'] || '6379', 10),
    ...(password !== undefined && { password }),
    db: parseInt(process.env['REDIS_DB'] || '0', 10),
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
}

// ============================================
// Default Options
// ============================================

/**
 * Default retry strategy
 */
export const DEFAULT_RETRY_STRATEGY: RetryStrategy = {
  maxAttempts: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
  maxDelay: 30000,
};

/**
 * Get default job options
 */
export function getDefaultJobOptions(overrides?: Partial<JobOptions>): JobOptions {
  return {
    attempts: DEFAULT_RETRY_STRATEGY.maxAttempts,
    backoff: {
      type: 'exponential',
      delay: DEFAULT_RETRY_STRATEGY.initialDelay,
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 1000, // Keep last 1000 failed jobs
    ...overrides,
  };
}

/**
 * Get default queue options
 */
export function getDefaultQueueOptions(prefix?: string): BullMQQueueOptions {
  return {
    prefix: prefix || 'bull',
    defaultJobOptions: getDefaultJobOptions(),
    sharedConnection: true,
  };
}

/**
 * Job priority values
 */
export const JOB_PRIORITY = {
  critical: 1,
  high: 2,
  normal: 3,
  low: 4,
} as const;

/**
 * Common cron patterns
 */
export const CRON_PATTERNS = {
  everyMinute: '* * * * *',
  every5Minutes: '*/5 * * * *',
  every15Minutes: '*/15 * * * *',
  every30Minutes: '*/30 * * * *',
  everyHour: '0 * * * *',
  every6Hours: '0 */6 * * *',
  every12Hours: '0 */12 * * *',
  daily: '0 0 * * *',
  dailyAt: (hour: number, minute: number = 0) => `${minute} ${hour} * * *`,
  weekly: '0 0 * * 0',
  weeklyOn: (day: number, hour: number = 0) => `0 ${hour} * * ${day}`,
  monthly: '0 0 1 * *',
  monthlyOn: (day: number, hour: number = 0) => `0 ${hour} ${day} * *`,
} as const;

// ============================================
// Health Check
// ============================================

/**
 * Check Redis connection health
 */
export async function checkQueueHealth(connection: BullMQConnectionOptions): Promise<{
  healthy: boolean;
  latency?: number;
  error?: string;
}> {
  const start = Date.now();

  try {
    // Dynamic import to avoid requiring ioredis at module load
    // ioredis exports differently in ESM vs CJS, handle both
    const ioredisModule = await import('ioredis');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const RedisClass = (ioredisModule as any).default ?? ioredisModule;
    const redis = new RedisClass({
      ...connection,
      maxRetriesPerRequest: 1,
      connectTimeout: 5000,
    }) as { ping: () => Promise<string>; quit: () => Promise<string> };

    await redis.ping();
    const latency = Date.now() - start;
    await redis.quit();

    return { healthy: true, latency };
  } catch (error) {
    return {
      healthy: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
