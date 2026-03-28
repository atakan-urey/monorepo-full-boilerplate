/**
 * Base Worker
 *
 * Abstract base class for creating typed BullMQ workers.
 *
 * @example
 * ```typescript
 * import { BaseWorker } from '@boilerplate/shared-backend/queue';
 * import type { EmailJobData, EmailJobResult } from '@boilerplate/types';
 *
 * class EmailWorker extends BaseWorker<EmailJobData, EmailJobResult> {
 *   constructor(connection: ConnectionOptions) {
 *     super('emails', connection, { concurrency: 5 });
 *   }
 *
 *   protected async process(job: Job<EmailJobData>): Promise<EmailJobResult> {
 *     const { to, template, context } = job.data;
 *
 *     await job.updateProgress(10);
 *     const result = await sendEmail(to, template, context);
 *     await job.updateProgress(100);
 *
 *     return { success: true, messageId: result.id };
 *   }
 *
 *   protected async onCompleted(job: Job<EmailJobData>, result: EmailJobResult): Promise<void> {
 *     console.log(`Email sent: ${result.messageId}`);
 *   }
 *
 *   protected async onFailed(job: Job<EmailJobData>, error: Error): Promise<void> {
 *     console.error(`Email failed: ${error.message}`);
 *   }
 * }
 * ```
 */

import type {
  BaseJobData,
  JobResult,
  WorkerConfig,
  WorkerMetrics,
  QueueJob,
} from '@boilerplate/types';
import type { BullMQConnectionOptions } from './bullmq.config';

// ============================================
// Types
// ============================================

/**
 * Worker interface (BullMQ Worker-like)
 */
interface WorkerInterface {
  name: string;
  run(): Promise<void>;
  pause(force?: boolean): Promise<void>;
  resume(): Promise<void>;
  close(force?: boolean): Promise<void>;
  isRunning(): boolean;
  on(event: string, listener: (...args: unknown[]) => void): void;
}

/**
 * Job interface (BullMQ Job-like)
 */
interface JobInterface<T> {
  id?: string;
  name: string;
  data: T;
  attemptsMade: number;
  updateProgress(progress: number | object): Promise<void>;
  log(message: string): Promise<void>;
  moveToDelayed(timestamp: number, token?: string): Promise<void>;
  getState(): Promise<string>;
}

/**
 * Worker event callbacks
 */
export interface WorkerEventCallbacks<T extends BaseJobData, R = unknown> {
  onCompleted?: (job: QueueJob<T>, result: R) => void | Promise<void>;
  onFailed?: (job: QueueJob<T>, error: Error) => void | Promise<void>;
  onProgress?: (job: QueueJob<T>, progress: number | object) => void | Promise<void>;
  onActive?: (job: QueueJob<T>) => void | Promise<void>;
  onStalled?: (jobId: string) => void | Promise<void>;
}

// ============================================
// Base Worker Class
// ============================================

/**
 * Abstract base worker class
 */
export abstract class BaseWorker<
  T extends BaseJobData = BaseJobData,
  R extends JobResult = JobResult,
> {
  protected worker: WorkerInterface | null = null;
  protected readonly queueName: string;
  protected readonly connectionOptions: BullMQConnectionOptions;
  protected readonly workerConfig: WorkerConfig;
  private initialized = false;
  private running = false;
  private processedCount = 0;
  private failedCount = 0;
  private totalProcessingTime = 0;

  constructor(
    queueName: string,
    connection: BullMQConnectionOptions,
    config?: Partial<WorkerConfig>,
  ) {
    this.queueName = queueName;
    this.connectionOptions = connection;
    this.workerConfig = {
      queueName,
      concurrency: 1,
      lockDuration: 30000,
      stalledInterval: 30000,
      maxStalledCount: 1,
      ...config,
    };
  }

  /**
   * Process a job - to be implemented by subclasses
   */
  protected abstract process(job: QueueJob<T>): Promise<R>;

  /**
   * Initialize the worker
   */
  protected async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Dynamic import of BullMQ
      const bullmq = await import('bullmq');
      const Worker = bullmq.Worker;

      this.worker = new Worker(
        this.queueName,
        async (job: unknown) => {
          const startTime = Date.now();
          const typedJob = this.wrapJob(job as JobInterface<T>);

          try {
            const result = await this.process(typedJob);
            this.processedCount++;
            this.totalProcessingTime += Date.now() - startTime;

            // Call completion hook
            await this.onCompleted(typedJob, result);

            return result;
          } catch (error) {
            this.failedCount++;

            // Call failure hook
            await this.onFailed(typedJob, error as Error);

            throw error;
          }
        },
        {
          connection: this.connectionOptions,
          ...(this.workerConfig.concurrency !== undefined && {
            concurrency: this.workerConfig.concurrency,
          }),
          ...(this.workerConfig.lockDuration !== undefined && {
            lockDuration: this.workerConfig.lockDuration,
          }),
          ...(this.workerConfig.stalledInterval !== undefined && {
            stalledInterval: this.workerConfig.stalledInterval,
          }),
          ...(this.workerConfig.maxStalledCount !== undefined && {
            maxStalledCount: this.workerConfig.maxStalledCount,
          }),
          ...(this.workerConfig.limiter !== undefined && { limiter: this.workerConfig.limiter }),
        },
      ) as unknown as WorkerInterface;

      // Set up event listeners
      this.setupEventListeners();

      this.initialized = true;
    } catch (error) {
      throw new Error(
        `Failed to initialize worker for '${this.queueName}': ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Wrap raw job to QueueJob interface
   */
  private wrapJob(job: JobInterface<T>): QueueJob<T> {
    return {
      id: job.id || '',
      name: job.name,
      data: job.data,
      attemptsMade: job.attemptsMade,
      updateProgress: (progress) => job.updateProgress(progress),
      log: (message) => job.log(message),
      moveToDelayed: (timestamp) => job.moveToDelayed(timestamp),
      getState: () => job.getState() as Promise<QueueJob<T>['id']>,
    } as QueueJob<T>;
  }

  /**
   * Set up event listeners
   */
  private setupEventListeners(): void {
    if (!this.worker) return;

    this.worker.on('active', (job: unknown) => {
      const typedJob = this.wrapJob(job as JobInterface<T>);
      this.onActive(typedJob).catch(console.error);
    });

    this.worker.on('progress', (job: unknown, progress: unknown) => {
      const typedJob = this.wrapJob(job as JobInterface<T>);
      this.onProgress(typedJob, progress as number | object).catch(console.error);
    });

    this.worker.on('stalled', (jobId: unknown) => {
      this.onStalled(jobId as string).catch(console.error);
    });

    this.worker.on('error', (error: unknown) => {
      this.onError(error as Error).catch(console.error);
    });
  }

  /**
   * Start the worker
   */
  async start(): Promise<void> {
    await this.initialize();
    if (this.worker && !this.running) {
      await this.worker.run();
      this.running = true;
    }
  }

  /**
   * Pause the worker
   */
  async pause(force = false): Promise<void> {
    if (this.worker) {
      await this.worker.pause(force);
      this.running = false;
    }
  }

  /**
   * Resume the worker
   */
  async resume(): Promise<void> {
    if (this.worker) {
      await this.worker.resume();
      this.running = true;
    }
  }

  /**
   * Close the worker
   */
  async close(force = false): Promise<void> {
    if (this.worker) {
      await this.worker.close(force);
      this.worker = null;
      this.initialized = false;
      this.running = false;
    }
  }

  /**
   * Check if worker is running
   */
  isRunning(): boolean {
    return this.running && (this.worker?.isRunning() ?? false);
  }

  /**
   * Get worker metrics
   */
  getMetrics(): WorkerMetrics {
    return {
      name: this.queueName,
      processed: this.processedCount,
      failed: this.failedCount,
      averageProcessingTime:
        this.processedCount > 0 ? this.totalProcessingTime / this.processedCount : 0,
      concurrency: this.workerConfig.concurrency || 1,
      running: this.running,
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.processedCount = 0;
    this.failedCount = 0;
    this.totalProcessingTime = 0;
  }

  // ============================================
  // Event Hooks (can be overridden)
  // ============================================

  /**
   * Called when a job completes successfully
   */
  protected async onCompleted(_job: QueueJob<T>, _result: R): Promise<void> {
    // Override in subclass
  }

  /**
   * Called when a job fails
   */
  protected async onFailed(_job: QueueJob<T>, _error: Error): Promise<void> {
    // Override in subclass
  }

  /**
   * Called when a job becomes active
   */
  protected async onActive(_job: QueueJob<T>): Promise<void> {
    // Override in subclass
  }

  /**
   * Called when a job reports progress
   */
  protected async onProgress(_job: QueueJob<T>, _progress: number | object): Promise<void> {
    // Override in subclass
  }

  /**
   * Called when a job stalls
   */
  protected async onStalled(_jobId: string): Promise<void> {
    // Override in subclass
  }

  /**
   * Called on worker error
   */
  protected async onError(_error: Error): Promise<void> {
    // Override in subclass
  }
}

// ============================================
// Factory Function
// ============================================

/**
 * Create a simple worker with a processor function
 */
export function createWorker<T extends BaseJobData = BaseJobData, R extends JobResult = JobResult>(
  queueName: string,
  connection: BullMQConnectionOptions,
  processor: (job: QueueJob<T>) => Promise<R>,
  config?: Partial<WorkerConfig>,
  callbacks?: WorkerEventCallbacks<T, R>,
): BaseWorker<T, R> {
  return new (class extends BaseWorker<T, R> {
    constructor() {
      super(queueName, connection, config);
    }

    protected override async process(job: QueueJob<T>): Promise<R> {
      return processor(job);
    }

    protected override async onCompleted(job: QueueJob<T>, result: R): Promise<void> {
      await callbacks?.onCompleted?.(job, result);
    }

    protected override async onFailed(job: QueueJob<T>, error: Error): Promise<void> {
      await callbacks?.onFailed?.(job, error);
    }

    protected override async onProgress(
      job: QueueJob<T>,
      progress: number | object,
    ): Promise<void> {
      await callbacks?.onProgress?.(job, progress);
    }

    protected override async onActive(job: QueueJob<T>): Promise<void> {
      await callbacks?.onActive?.(job);
    }

    protected override async onStalled(jobId: string): Promise<void> {
      await callbacks?.onStalled?.(jobId);
    }
  })();
}
