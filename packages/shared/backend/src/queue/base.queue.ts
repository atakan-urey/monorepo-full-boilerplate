/**
 * Base Queue
 *
 * Abstract base class for creating typed BullMQ queues.
 *
 * @example
 * ```typescript
 * import { BaseQueue } from '@boilerplate/shared-backend/queue';
 * import type { EmailJobData } from '@boilerplate/types';
 *
 * class EmailQueue extends BaseQueue<EmailJobData> {
 *   constructor(connection: ConnectionOptions) {
 *     super('emails', connection, {
 *       defaultJobOptions: {
 *         attempts: 5,
 *         backoff: { type: 'exponential', delay: 1000 },
 *       },
 *     });
 *   }
 *
 *   async sendEmail(to: string, template: string, context: object) {
 *     return this.add('send', { to, template, context });
 *   }
 * }
 * ```
 */

import type { BaseJobData, JobOptions, QueueMetrics } from '@boilerplate/types';
import type { BullMQConnectionOptions, BullMQQueueOptions } from './bullmq.config';
import { getDefaultJobOptions } from './bullmq.config';

// ============================================
// Types
// ============================================

/**
 * Queue interface (BullMQ Queue-like)
 */
interface QueueInterface<T> {
  name: string;
  add(name: string, data: T, opts?: Record<string, unknown>): Promise<{ id?: string }>;
  addBulk(
    jobs: Array<{ name: string; data: T; opts?: Record<string, unknown> }>,
  ): Promise<Array<{ id?: string }>>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  obliterate(opts?: { force?: boolean }): Promise<void>;
  drain(): Promise<void>;
  clean(grace: number, limit: number, type: string): Promise<string[]>;
  getJobCounts(): Promise<Record<string, number>>;
  getJobs(
    types: string[],
    start?: number,
    end?: number,
  ): Promise<Array<{ id: string; data: T; attemptsMade: number }>>;
  getJob(id: string): Promise<{ id: string; data: T; attemptsMade: number } | null>;
  close(): Promise<void>;
}

/**
 * Job added result
 */
export interface AddJobResult {
  id: string;
  name: string;
  queue: string;
}

// ============================================
// Base Queue Class
// ============================================

/**
 * Abstract base queue class
 */
export abstract class BaseQueue<T extends BaseJobData = BaseJobData> {
  protected queue: QueueInterface<T> | null = null;
  protected readonly queueName: string;
  protected readonly connectionOptions: BullMQConnectionOptions;
  protected readonly queueOptions: BullMQQueueOptions;
  private initialized = false;

  constructor(name: string, connection: BullMQConnectionOptions, options?: BullMQQueueOptions) {
    this.queueName = name;
    this.connectionOptions = connection;
    this.queueOptions = {
      defaultJobOptions: getDefaultJobOptions(),
      ...options,
    };
  }

  /**
   * Initialize the queue (lazy initialization)
   */
  protected async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Dynamic import of BullMQ
      const bullmq = await import('bullmq');
      const Queue = bullmq.Queue;

      this.queue = new Queue(this.queueName, {
        connection: this.connectionOptions,
        ...(this.queueOptions.prefix !== undefined && { prefix: this.queueOptions.prefix }),
        defaultJobOptions: this.queueOptions.defaultJobOptions as Record<string, unknown>,
      }) as unknown as QueueInterface<T>;

      this.initialized = true;
    } catch (error) {
      throw new Error(
        `Failed to initialize queue '${this.queueName}': ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Get the underlying BullMQ queue
   */
  async getQueue(): Promise<QueueInterface<T>> {
    await this.initialize();
    if (!this.queue) {
      throw new Error(`Queue '${this.queueName}' not initialized`);
    }
    return this.queue;
  }

  /**
   * Get queue name
   */
  getName(): string {
    return this.queueName;
  }

  /**
   * Add a job to the queue
   */
  async add(name: string, data: T, options?: JobOptions): Promise<AddJobResult> {
    const queue = await this.getQueue();

    const enrichedData: T = {
      ...data,
      createdAt: data.createdAt || new Date().toISOString(),
    };

    const job = await queue.add(name, enrichedData, options as Record<string, unknown>);

    return {
      id: job.id || '',
      name,
      queue: this.queueName,
    };
  }

  /**
   * Add multiple jobs to the queue
   */
  async addBulk(
    jobs: Array<{ name: string; data: T; options?: JobOptions }>,
  ): Promise<AddJobResult[]> {
    const queue = await this.getQueue();

    const enrichedJobs = jobs.map((job) => ({
      name: job.name,
      data: {
        ...job.data,
        createdAt: job.data.createdAt || new Date().toISOString(),
      },
      opts: job.options as Record<string, unknown>,
    }));

    const results = await queue.addBulk(enrichedJobs);

    return results.map((result, index) => ({
      id: result.id || '',
      name: jobs[index]?.name ?? '',
      queue: this.queueName,
    }));
  }

  /**
   * Schedule a job for later execution
   */
  async schedule(
    name: string,
    data: T,
    delay: number,
    options?: Omit<JobOptions, 'delay'>,
  ): Promise<AddJobResult> {
    return this.add(name, data, { ...options, delay });
  }

  /**
   * Add a repeating job
   */
  async addRepeating(
    name: string,
    data: T,
    pattern: string,
    options?: Omit<JobOptions, 'repeat'>,
  ): Promise<AddJobResult> {
    return this.add(name, data, {
      ...options,
      repeat: { pattern },
      jobId: `${name}:repeating`, // Ensures only one instance
    });
  }

  /**
   * Remove a repeating job
   */
  async removeRepeating(name: string): Promise<boolean> {
    const queue = await this.getQueue();
    try {
      // @ts-expect-error - removeRepeatableByKey exists on BullMQ Queue
      await queue.removeRepeatableByKey?.(`${name}:repeating`);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Pause the queue
   */
  async pause(): Promise<void> {
    const queue = await this.getQueue();
    await queue.pause();
  }

  /**
   * Resume the queue
   */
  async resume(): Promise<void> {
    const queue = await this.getQueue();
    await queue.resume();
  }

  /**
   * Get queue metrics
   */
  async getMetrics(): Promise<QueueMetrics> {
    const queue = await this.getQueue();
    const counts = await queue.getJobCounts();

    return {
      name: this.queueName,
      waiting: counts['waiting'] || 0,
      active: counts['active'] || 0,
      completed: counts['completed'] || 0,
      failed: counts['failed'] || 0,
      delayed: counts['delayed'] || 0,
      paused: counts['paused'] || 0,
    };
  }

  /**
   * Get jobs by status
   */
  async getJobs(
    status: 'waiting' | 'active' | 'completed' | 'failed' | 'delayed',
    start = 0,
    end = 100,
  ): Promise<Array<{ id: string; data: T; attemptsMade: number }>> {
    const queue = await this.getQueue();
    return queue.getJobs([status], start, end);
  }

  /**
   * Get a specific job
   */
  async getJob(id: string): Promise<{ id: string; data: T; attemptsMade: number } | null> {
    const queue = await this.getQueue();
    return queue.getJob(id);
  }

  /**
   * Clean old jobs
   */
  async clean(
    status: 'completed' | 'failed',
    olderThan: number = 24 * 60 * 60 * 1000, // 24 hours
    limit = 1000,
  ): Promise<string[]> {
    const queue = await this.getQueue();
    return queue.clean(olderThan, limit, status);
  }

  /**
   * Drain the queue (remove all waiting jobs)
   */
  async drain(): Promise<void> {
    const queue = await this.getQueue();
    await queue.drain();
  }

  /**
   * Obliterate the queue (remove all jobs and queue data)
   */
  async obliterate(force = false): Promise<void> {
    const queue = await this.getQueue();
    await queue.obliterate({ force });
  }

  /**
   * Close the queue connection
   */
  async close(): Promise<void> {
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
 * Create a simple queue instance
 */
export function createQueue<T extends BaseJobData = BaseJobData>(
  name: string,
  connection: BullMQConnectionOptions,
  options?: BullMQQueueOptions,
): BaseQueue<T> {
  return new (class extends BaseQueue<T> {
    constructor() {
      super(name, connection, options);
    }
  })();
}
