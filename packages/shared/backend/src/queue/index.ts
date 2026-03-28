/**
 * Queue Module
 *
 * Background job processing with BullMQ, including typed queues,
 * workers, and scheduled jobs.
 *
 * @example
 * ```typescript
 * import {
 *   createQueue,
 *   createWorker,
 *   JobScheduler,
 *   createConnectionFromEnv,
 *   CRON_PATTERNS,
 * } from '@boilerplate/shared-backend/queue';
 *
 * // Create connection
 * const connection = createConnectionFromEnv();
 *
 * // Create a queue
 * const emailQueue = createQueue<EmailJobData>('emails', connection);
 *
 * // Add a job
 * await emailQueue.add('welcome', {
 *   to: 'user@example.com',
 *   template: 'welcome',
 *   context: { name: 'John' },
 * });
 *
 * // Create a worker
 * const emailWorker = createWorker<EmailJobData, EmailJobResult>(
 *   'emails',
 *   connection,
 *   async (job) => {
 *     await sendEmail(job.data);
 *     return { success: true };
 *   },
 *   { concurrency: 5 },
 * );
 *
 * await emailWorker.start();
 *
 * // Schedule recurring jobs
 * const scheduler = new JobScheduler(connection, { queueName: 'scheduled' });
 *
 * scheduler.register({
 *   key: 'daily-report',
 *   name: 'generate-report',
 *   pattern: CRON_PATTERNS.dailyAt(9, 0),
 *   data: { reportType: 'daily-summary' },
 *   timezone: 'Europe/Istanbul',
 * });
 *
 * await scheduler.start();
 * ```
 *
 * @module @boilerplate/shared-backend/queue
 */

// Configuration
export {
  createQueueConnection,
  createConnectionFromEnv,
  getDefaultJobOptions,
  getDefaultQueueOptions,
  checkQueueHealth,
  JOB_PRIORITY,
  CRON_PATTERNS,
  DEFAULT_RETRY_STRATEGY,
} from './bullmq.config';

export type { BullMQConnectionOptions, BullMQQueueOptions } from './bullmq.config';

// Base Queue
export { BaseQueue, createQueue } from './base.queue';
export type { AddJobResult } from './base.queue';

// Base Worker
export { BaseWorker, createWorker } from './base.worker';
export type { WorkerEventCallbacks } from './base.worker';

// Scheduler
export { JobScheduler, createScheduler, CLEANUP_JOBS } from './scheduler';

// Re-export types from @boilerplate/types
export type {
  // Job types
  JobStatus,
  JobPriority,
  BaseJobData,
  EmailJobData,
  NotificationJobData,
  CleanupJobData,
  WebhookJobData,
  ReportJobData,
  // Result types
  JobResult,
  EmailJobResult,
  NotificationJobResult,
  // Configuration types
  RetryStrategy,
  QueueConfig,
  RedisConnectionConfig,
  JobOptions,
  WorkerConfig,
  QueueJob,
  JobProcessor,
  // Scheduler types
  ScheduledJob,
  SchedulerConfig,
  // Metrics types
  QueueMetrics,
  WorkerMetrics,
  // Event types
  QueueEventType,
  QueueEventHandler,
  // Admin types
  BullBoardConfig,
} from '@boilerplate/types';
