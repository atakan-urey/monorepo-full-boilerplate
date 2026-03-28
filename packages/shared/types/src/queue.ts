/**
 * Queue Types
 *
 * Types for background job processing with BullMQ.
 *
 * @module @boilerplate/types/queue
 */

// ============================================
// Job Types
// ============================================

/**
 * Job status
 */
export type JobStatus = 'waiting' | 'active' | 'completed' | 'failed' | 'delayed' | 'paused';

/**
 * Job priority levels
 */
export type JobPriority = 'critical' | 'high' | 'normal' | 'low';

/**
 * Base job data interface
 */
export interface BaseJobData {
  /** Unique job identifier (auto-generated if not provided) */
  id?: string;
  /** Job name/type */
  name?: string;
  /** Timestamp when job was created */
  createdAt?: string;
  /** Correlation ID for tracing */
  correlationId?: string;
  /** User ID who triggered the job */
  userId?: string;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Email job data
 */
export interface EmailJobData extends BaseJobData {
  to: string | string[];
  subject: string;
  template: string;
  context: Record<string, unknown>;
  attachments?: Array<{
    filename: string;
    content?: string;
    path?: string;
  }>;
}

/**
 * Notification job data
 */
export interface NotificationJobData extends BaseJobData {
  userId: string;
  type: 'push' | 'sms' | 'in-app';
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channels?: string[];
}

/**
 * Cleanup job data
 */
export interface CleanupJobData extends BaseJobData {
  type: 'expired-sessions' | 'old-logs' | 'temp-files' | 'orphaned-uploads';
  olderThan?: string; // ISO date string
  dryRun?: boolean;
}

/**
 * Webhook job data
 */
export interface WebhookJobData extends BaseJobData {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
  timeout?: number;
  retryOn?: number[]; // HTTP status codes to retry on
}

/**
 * Report generation job data
 */
export interface ReportJobData extends BaseJobData {
  reportType: string;
  parameters: Record<string, unknown>;
  format: 'pdf' | 'csv' | 'xlsx' | 'json';
  destination: 'email' | 's3' | 'local';
  recipients?: string[];
}

// ============================================
// Job Result Types
// ============================================

/**
 * Base job result
 */
export interface JobResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
    stack?: string;
  };
  duration?: number;
  retryCount?: number;
}

/**
 * Email job result
 */
export interface EmailJobResult extends JobResult {
  messageId?: string;
  accepted?: string[];
  rejected?: string[];
}

/**
 * Notification job result
 */
export interface NotificationJobResult extends JobResult {
  delivered: boolean;
  deviceTokens?: string[];
  failedTokens?: string[];
}

// ============================================
// Queue Configuration Types
// ============================================

/**
 * Retry strategy
 */
export interface RetryStrategy {
  /** Maximum number of retry attempts */
  maxAttempts: number;
  /** Initial delay in milliseconds */
  initialDelay: number;
  /** Backoff multiplier */
  backoffMultiplier: number;
  /** Maximum delay in milliseconds */
  maxDelay: number;
}

/**
 * Queue configuration
 */
export interface QueueConfig {
  /** Queue name */
  name: string;
  /** Redis connection string or configuration */
  connection?: string | RedisConnectionConfig;
  /** Default job options */
  defaultJobOptions?: JobOptions;
  /** Retry strategy */
  retryStrategy?: RetryStrategy;
  /** Rate limiting */
  limiter?: {
    max: number;
    duration: number;
  };
  /** Enable metrics collection */
  metrics?: boolean;
}

/**
 * Redis connection configuration
 */
export interface RedisConnectionConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  tls?: boolean;
  keyPrefix?: string;
}

/**
 * Job options
 */
export interface JobOptions {
  /** Job priority (lower = higher priority) */
  priority?: number;
  /** Delay before processing (ms) */
  delay?: number;
  /** Number of retry attempts */
  attempts?: number;
  /** Backoff settings */
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  /** Remove job after completion */
  removeOnComplete?: boolean | number;
  /** Remove job after failure */
  removeOnFail?: boolean | number;
  /** Job timeout in milliseconds */
  timeout?: number;
  /** Repeat configuration */
  repeat?: {
    pattern?: string; // Cron pattern
    every?: number; // Interval in ms
    limit?: number; // Max repetitions
    tz?: string; // Timezone
    startDate?: Date | string;
    endDate?: Date | string;
  };
  /** Unique job ID */
  jobId?: string;
}

// ============================================
// Worker Configuration Types
// ============================================

/**
 * Worker configuration
 */
export interface WorkerConfig {
  /** Queue name to process */
  queueName: string;
  /** Number of concurrent jobs */
  concurrency?: number;
  /** Lock duration in milliseconds */
  lockDuration?: number;
  /** Lock renew time in milliseconds */
  lockRenewTime?: number;
  /** Enable stalledInterval check */
  stalledInterval?: number;
  /** Maximum stalled count before failing */
  maxStalledCount?: number;
  /** Rate limiting */
  limiter?: {
    max: number;
    duration: number;
  };
}

/**
 * Worker processor function
 */
export type JobProcessor<T extends BaseJobData = BaseJobData, R = unknown> = (
  job: QueueJob<T>,
) => Promise<R>;

// ============================================
// Job Instance Types
// ============================================

/**
 * Queue job instance (simplified)
 */
export interface QueueJob<T extends BaseJobData = BaseJobData> {
  /** Job ID */
  id: string;
  /** Job name */
  name: string;
  /** Job data */
  data: T;
  /** Attempt number */
  attemptsMade: number;
  /** Update job progress */
  updateProgress(progress: number | object): Promise<void>;
  /** Log a message */
  log(message: string): Promise<void>;
  /** Move to delayed state */
  moveToDelayed(timestamp: number): Promise<void>;
  /** Get current state */
  getState(): Promise<JobStatus>;
}

// ============================================
// Scheduler Types
// ============================================

/**
 * Scheduled job definition
 */
export interface ScheduledJob<T extends BaseJobData = BaseJobData> {
  /** Unique job key */
  key: string;
  /** Job name */
  name: string;
  /** Cron pattern */
  pattern: string;
  /** Job data */
  data: T;
  /** Job options */
  options?: JobOptions;
  /** Timezone */
  timezone?: string;
  /** Description */
  description?: string;
  /** Whether job is enabled */
  enabled?: boolean;
}

/**
 * Scheduler configuration
 */
export interface SchedulerConfig {
  /** Queue to use for scheduled jobs */
  queueName: string;
  /** Default timezone */
  timezone?: string;
  /** Enable scheduler on startup */
  autoStart?: boolean;
}

// ============================================
// Metrics Types
// ============================================

/**
 * Queue metrics
 */
export interface QueueMetrics {
  /** Queue name */
  name: string;
  /** Jobs waiting to be processed */
  waiting: number;
  /** Jobs currently being processed */
  active: number;
  /** Successfully completed jobs */
  completed: number;
  /** Failed jobs */
  failed: number;
  /** Delayed jobs */
  delayed: number;
  /** Paused jobs */
  paused: number;
}

/**
 * Worker metrics
 */
export interface WorkerMetrics {
  /** Worker name */
  name: string;
  /** Jobs processed */
  processed: number;
  /** Jobs failed */
  failed: number;
  /** Average processing time (ms) */
  averageProcessingTime: number;
  /** Current concurrency */
  concurrency: number;
  /** Whether worker is running */
  running: boolean;
}

// ============================================
// Event Types
// ============================================

/**
 * Queue event types
 */
export type QueueEventType =
  | 'waiting'
  | 'active'
  | 'completed'
  | 'failed'
  | 'delayed'
  | 'progress'
  | 'stalled'
  | 'removed'
  | 'drained';

/**
 * Queue event handler
 */
export type QueueEventHandler<T extends BaseJobData = BaseJobData> = (
  job: QueueJob<T>,
  result?: unknown,
  error?: Error,
) => void | Promise<void>;

// ============================================
// Admin UI Types
// ============================================

/**
 * Bull Board configuration
 */
export interface BullBoardConfig {
  /** Base path for the UI */
  basePath?: string;
  /** Authentication middleware */
  authMiddleware?: unknown;
  /** UI title */
  title?: string;
  /** Favicon path */
  favicon?: string;
}
