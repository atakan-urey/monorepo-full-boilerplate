/**
 * Job Scheduler
 *
 * Manages scheduled/repeating jobs with cron patterns.
 *
 * @example
 * ```typescript
 * import { JobScheduler, CRON_PATTERNS } from '@boilerplate/shared-backend/queue';
 *
 * const scheduler = new JobScheduler(connection, { queueName: 'scheduled' });
 *
 * // Register a daily cleanup job
 * scheduler.register({
 *   key: 'daily-cleanup',
 *   name: 'cleanup',
 *   pattern: CRON_PATTERNS.daily,
 *   data: { type: 'expired-sessions' },
 *   timezone: 'Europe/Istanbul',
 * });
 *
 * // Start scheduler
 * await scheduler.start();
 * ```
 */

import type {
  BaseJobData,
  CleanupJobData,
  ScheduledJob,
  SchedulerConfig,
  JobOptions,
} from '@boilerplate/types';
import type { BullMQConnectionOptions } from './bullmq.config';

// ============================================
// Types
// ============================================

/**
 * Queue interface for scheduler
 */
interface SchedulerQueueInterface<T> {
  add(
    name: string,
    data: T,
    opts?: Record<string, unknown>,
  ): Promise<{ id?: string; name: string }>;
  removeRepeatableByKey(key: string): Promise<boolean>;
  getRepeatableJobs(): Promise<Array<{ key: string; name: string; next?: number }>>;
  close(): Promise<void>;
}

/**
 * Registered job entry
 */
interface RegisteredJob<T extends BaseJobData = BaseJobData> {
  job: ScheduledJob<T>;
  active: boolean;
  lastRun?: string;
  nextRun?: string;
}

// ============================================
// Scheduler Class
// ============================================

/**
 * Job Scheduler for managing scheduled/repeating jobs
 */
export class JobScheduler<T extends BaseJobData = BaseJobData> {
  private queue: SchedulerQueueInterface<T> | null = null;
  private readonly connectionOptions: BullMQConnectionOptions;
  private readonly config: SchedulerConfig;
  private readonly registeredJobs: Map<string, RegisteredJob<T>> = new Map();
  private initialized = false;
  private started = false;

  constructor(connection: BullMQConnectionOptions, config: SchedulerConfig) {
    this.connectionOptions = connection;
    this.config = {
      timezone: 'UTC',
      autoStart: true,
      ...config,
    };
  }

  /**
   * Initialize the scheduler queue
   */
  private async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      const bullmq = await import('bullmq');
      const Queue = bullmq.Queue;

      this.queue = new Queue(this.config.queueName, {
        connection: this.connectionOptions,
      }) as unknown as SchedulerQueueInterface<T>;

      this.initialized = true;
    } catch (error) {
      throw new Error(
        `Failed to initialize scheduler: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Register a scheduled job
   */
  register(job: ScheduledJob<T>): void {
    if (this.registeredJobs.has(job.key)) {
      throw new Error(`Job with key '${job.key}' is already registered`);
    }

    // Use conditional spreading to avoid exactOptionalPropertyTypes issues
    const resolvedTimezone = job.timezone || this.config.timezone;
    this.registeredJobs.set(job.key, {
      job: {
        ...job,
        enabled: job.enabled ?? true,
        ...(resolvedTimezone !== undefined && { timezone: resolvedTimezone }),
      },
      active: false,
    });
  }

  /**
   * Unregister a scheduled job
   */
  async unregister(key: string): Promise<boolean> {
    const entry = this.registeredJobs.get(key);
    if (!entry) return false;

    // Remove from queue if active
    if (entry.active && this.queue) {
      await this.removeJob(key);
    }

    this.registeredJobs.delete(key);
    return true;
  }

  /**
   * Start the scheduler
   */
  async start(): Promise<void> {
    await this.initialize();
    if (this.started) return;

    // Schedule all enabled jobs
    for (const [key, entry] of this.registeredJobs) {
      if (entry.job.enabled) {
        await this.scheduleJob(key);
      }
    }

    this.started = true;
  }

  /**
   * Stop the scheduler
   */
  async stop(): Promise<void> {
    if (!this.started) return;

    // Remove all active jobs
    for (const [key, entry] of this.registeredJobs) {
      if (entry.active) {
        await this.removeJob(key);
      }
    }

    this.started = false;
  }

  /**
   * Schedule a specific job
   */
  private async scheduleJob(key: string): Promise<void> {
    const entry = this.registeredJobs.get(key);
    if (!entry || !this.queue) return;

    const { job } = entry;
    const jobOptions: JobOptions = {
      ...job.options,
      repeat: {
        pattern: job.pattern,
        ...(job.timezone !== undefined && { tz: job.timezone }),
      },
      jobId: key,
    };

    await this.queue.add(job.name, job.data, jobOptions as Record<string, unknown>);

    entry.active = true;
    entry.nextRun = await this.calculateNextRun(job.pattern, job.timezone);
  }

  /**
   * Remove a job from the schedule
   */
  private async removeJob(key: string): Promise<void> {
    const entry = this.registeredJobs.get(key);
    if (!entry || !this.queue) return;

    await this.queue.removeRepeatableByKey(key);
    entry.active = false;
  }

  /**
   * Enable a job
   */
  async enable(key: string): Promise<boolean> {
    const entry = this.registeredJobs.get(key);
    if (!entry) return false;

    entry.job.enabled = true;
    if (this.started && !entry.active) {
      await this.scheduleJob(key);
    }

    return true;
  }

  /**
   * Disable a job
   */
  async disable(key: string): Promise<boolean> {
    const entry = this.registeredJobs.get(key);
    if (!entry) return false;

    entry.job.enabled = false;
    if (entry.active) {
      await this.removeJob(key);
    }

    return true;
  }

  /**
   * Trigger a job immediately (outside of schedule)
   */
  async triggerNow(key: string, overrideData?: Partial<T>): Promise<string> {
    await this.initialize();
    const entry = this.registeredJobs.get(key);
    if (!entry || !this.queue) {
      throw new Error(`Job '${key}' not found`);
    }

    const data = { ...entry.job.data, ...overrideData } as T;
    const result = await this.queue.add(entry.job.name, data, {
      jobId: `${key}:manual:${Date.now()}`,
    });

    return result.id || '';
  }

  /**
   * Get all registered jobs
   */
  getRegisteredJobs(): Array<{
    key: string;
    name: string;
    pattern: string;
    enabled: boolean;
    active: boolean;
    nextRun?: string;
    lastRun?: string;
  }> {
    return Array.from(this.registeredJobs.entries()).map(([key, entry]) => ({
      key,
      name: entry.job.name,
      pattern: entry.job.pattern,
      enabled: entry.job.enabled ?? true,
      active: entry.active,
      ...(entry.nextRun !== undefined && { nextRun: entry.nextRun }),
      ...(entry.lastRun !== undefined && { lastRun: entry.lastRun }),
    }));
  }

  /**
   * Get active jobs from the queue
   */
  async getActiveJobs(): Promise<Array<{ key: string; name: string; next?: Date }>> {
    await this.initialize();
    if (!this.queue) return [];

    const repeatableJobs = await this.queue.getRepeatableJobs();
    return repeatableJobs.map((job) => {
      const nextDate = job.next ? new Date(job.next) : undefined;
      return {
        key: job.key,
        name: job.name,
        ...(nextDate !== undefined && { next: nextDate }),
      };
    });
  }

  /**
   * Update job data
   */
  async updateJobData(key: string, data: Partial<T>): Promise<boolean> {
    const entry = this.registeredJobs.get(key);
    if (!entry) return false;

    entry.job.data = { ...entry.job.data, ...data };

    // Re-schedule if active
    if (entry.active) {
      await this.removeJob(key);
      await this.scheduleJob(key);
    }

    return true;
  }

  /**
   * Update job pattern
   */
  async updatePattern(key: string, pattern: string): Promise<boolean> {
    const entry = this.registeredJobs.get(key);
    if (!entry) return false;

    entry.job.pattern = pattern;

    // Re-schedule if active
    if (entry.active) {
      await this.removeJob(key);
      await this.scheduleJob(key);
    }

    return true;
  }

  /**
   * Calculate next run time based on cron pattern
   */
  private async calculateNextRun(pattern: string, timezone?: string): Promise<string> {
    try {
      const cronParser = await import('cron-parser');
      const options: Record<string, unknown> = {};
      if (timezone !== undefined) {
        options['tz'] = timezone;
      }
      const interval = cronParser.parseExpression(pattern, options);
      return interval.next().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }

  /**
   * Close the scheduler
   */
  async close(): Promise<void> {
    await this.stop();
    if (this.queue) {
      await this.queue.close();
      this.queue = null;
      this.initialized = false;
    }
  }
}

// ============================================
// Factory Function
// ============================================

/**
 * Create a job scheduler
 */
export function createScheduler<T extends BaseJobData = BaseJobData>(
  connection: BullMQConnectionOptions,
  config: SchedulerConfig,
): JobScheduler<T> {
  return new JobScheduler<T>(connection, config);
}

// ============================================
// Common Scheduled Jobs
// ============================================

/**
 * Predefined cleanup job configurations
 */
export const CLEANUP_JOBS = {
  expiredSessions: (olderThanHours: number = 24): ScheduledJob<CleanupJobData> => ({
    key: 'cleanup:expired-sessions',
    name: 'cleanup',
    pattern: '0 */6 * * *', // Every 6 hours
    data: {
      type: 'expired-sessions',
      olderThan: new Date(Date.now() - olderThanHours * 60 * 60 * 1000).toISOString(),
    },
    description: 'Clean up expired user sessions',
  }),

  oldLogs: (olderThanDays: number = 30): ScheduledJob<CleanupJobData> => ({
    key: 'cleanup:old-logs',
    name: 'cleanup',
    pattern: '0 2 * * *', // Daily at 2 AM
    data: {
      type: 'old-logs',
      olderThan: new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString(),
    },
    description: 'Clean up old log entries',
  }),

  tempFiles: (olderThanHours: number = 12): ScheduledJob<CleanupJobData> => ({
    key: 'cleanup:temp-files',
    name: 'cleanup',
    pattern: '0 */12 * * *', // Every 12 hours
    data: {
      type: 'temp-files',
      olderThan: new Date(Date.now() - olderThanHours * 60 * 60 * 1000).toISOString(),
    },
    description: 'Clean up temporary files',
  }),

  orphanedUploads: (olderThanDays: number = 7): ScheduledJob<CleanupJobData> => ({
    key: 'cleanup:orphaned-uploads',
    name: 'cleanup',
    pattern: '0 3 * * 0', // Weekly on Sunday at 3 AM
    data: {
      type: 'orphaned-uploads',
      olderThan: new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString(),
    },
    description: 'Clean up orphaned file uploads',
  }),
} as const;
