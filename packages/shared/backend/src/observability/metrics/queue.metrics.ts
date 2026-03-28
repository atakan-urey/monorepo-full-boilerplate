import { Metrics, getMetrics } from '../metrics';
import type { Counter, Gauge, Histogram } from 'prom-client';

export interface QueueMetricsConfig {
  metrics?: Metrics;
}

/**
 * Queue/Messaging metrics for monitoring message processing
 * Works with Kafka, RabbitMQ, Bull, or any other queue system
 */
export class QueueMetrics {
  private metrics: Metrics;

  // Queue size metrics
  private messagesPending: Gauge;
  private messagesDelayed: Gauge;

  // Processing metrics
  private messagesProducedTotal: Counter;
  private messagesConsumedTotal: Counter;
  private messagesFailedTotal: Counter;
  private processingDuration: Histogram;

  // Consumer metrics
  private consumerLag: Gauge;
  private activeConsumers: Gauge;

  // Dead letter queue metrics
  private dlqMessagesTotal: Counter;

  constructor(config: QueueMetricsConfig = {}) {
    this.metrics = config.metrics || getMetrics();

    // ============ Queue Size Metrics ============

    this.messagesPending = this.metrics.createGauge(
      'queue_messages_pending',
      'Number of messages waiting to be processed',
      ['queue_name', 'topic'],
    );

    this.messagesDelayed = this.metrics.createGauge(
      'queue_messages_delayed',
      'Number of delayed/scheduled messages',
      ['queue_name'],
    );

    // ============ Processing Metrics ============

    this.messagesProducedTotal = this.metrics.createCounter(
      'queue_messages_produced_total',
      'Total number of messages produced/published',
      ['queue_name', 'topic', 'status'],
    );

    this.messagesConsumedTotal = this.metrics.createCounter(
      'queue_messages_consumed_total',
      'Total number of messages consumed/processed',
      ['queue_name', 'topic', 'status'],
    );

    this.messagesFailedTotal = this.metrics.createCounter(
      'queue_messages_failed_total',
      'Total number of failed message processing attempts',
      ['queue_name', 'topic', 'error_type'],
    );

    this.processingDuration = this.metrics.createHistogram(
      'queue_processing_duration_seconds',
      'Duration of message processing in seconds',
      ['queue_name', 'topic'],
      [0.001, 0.01, 0.1, 0.5, 1, 5, 10, 30, 60],
    );

    // ============ Consumer Metrics ============

    this.consumerLag = this.metrics.createGauge(
      'queue_consumer_lag',
      'Consumer lag (number of messages behind)',
      ['queue_name', 'topic', 'consumer_group'],
    );

    this.activeConsumers = this.metrics.createGauge(
      'queue_active_consumers',
      'Number of active consumers',
      ['queue_name', 'consumer_group'],
    );

    // ============ DLQ Metrics ============

    this.dlqMessagesTotal = this.metrics.createCounter(
      'queue_dlq_messages_total',
      'Total number of messages sent to dead letter queue',
      ['queue_name', 'topic', 'reason'],
    );
  }

  // ============ Queue Size Methods ============

  /**
   * Set pending message count
   */
  setPendingMessages(count: number, queueName: string, topic: string = 'default'): void {
    this.messagesPending.set({ queue_name: queueName, topic }, count);
  }

  /**
   * Set delayed message count
   */
  setDelayedMessages(count: number, queueName: string): void {
    this.messagesDelayed.set({ queue_name: queueName }, count);
  }

  // ============ Producer Methods ============

  /**
   * Record a produced message
   */
  recordProduced(
    queueName: string,
    topic: string = 'default',
    status: 'success' | 'failure' = 'success',
  ): void {
    this.messagesProducedTotal.inc({ queue_name: queueName, topic, status });
  }

  /**
   * Record multiple produced messages
   */
  recordProducedBatch(
    count: number,
    queueName: string,
    topic: string = 'default',
    status: 'success' | 'failure' = 'success',
  ): void {
    this.messagesProducedTotal.inc({ queue_name: queueName, topic, status }, count);
  }

  // ============ Consumer Methods ============

  /**
   * Record a consumed/processed message
   */
  recordConsumed(
    queueName: string,
    topic: string = 'default',
    status: 'success' | 'failure' = 'success',
  ): void {
    this.messagesConsumedTotal.inc({ queue_name: queueName, topic, status });
  }

  /**
   * Record a failed message
   */
  recordFailed(queueName: string, topic: string = 'default', errorType: string = 'unknown'): void {
    this.messagesFailedTotal.inc({ queue_name: queueName, topic, error_type: errorType });
  }

  /**
   * Start timing message processing - returns end function
   */
  startProcessingTimer(queueName: string, topic: string = 'default'): () => void {
    return this.processingDuration.startTimer({ queue_name: queueName, topic });
  }

  /**
   * Observe processing duration directly
   */
  observeProcessingDuration(queueName: string, topic: string, durationSeconds: number): void {
    this.processingDuration.observe({ queue_name: queueName, topic }, durationSeconds);
  }

  /**
   * Set consumer lag
   */
  setConsumerLag(
    lag: number,
    queueName: string,
    topic: string = 'default',
    consumerGroup: string = 'default',
  ): void {
    this.consumerLag.set({ queue_name: queueName, topic, consumer_group: consumerGroup }, lag);
  }

  /**
   * Set active consumer count
   */
  setActiveConsumers(count: number, queueName: string, consumerGroup: string = 'default'): void {
    this.activeConsumers.set({ queue_name: queueName, consumer_group: consumerGroup }, count);
  }

  // ============ DLQ Methods ============

  /**
   * Record a message sent to DLQ
   */
  recordDLQ(queueName: string, topic: string = 'default', reason: string = 'unknown'): void {
    this.dlqMessagesTotal.inc({ queue_name: queueName, topic, reason });
  }

  // ============ Convenience Wrappers ============

  /**
   * Wrap a message handler with metrics
   */
  async withMetrics<T>(queueName: string, topic: string, handler: () => Promise<T>): Promise<T> {
    const endTimer = this.startProcessingTimer(queueName, topic);

    try {
      const result = await handler();
      this.recordConsumed(queueName, topic, 'success');
      return result;
    } catch (error) {
      this.recordConsumed(queueName, topic, 'failure');
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      this.recordFailed(queueName, topic, errorType);
      throw error;
    } finally {
      endTimer();
    }
  }

  /**
   * Create a message handler wrapper function
   */
  createHandler<T, R>(
    queueName: string,
    topic: string,
    handler: (message: T) => Promise<R>,
  ): (message: T) => Promise<R> {
    return async (message: T) => {
      return this.withMetrics(queueName, topic, () => handler(message));
    };
  }
}

let defaultQueueMetrics: QueueMetrics | null = null;

/**
 * Initialize queue metrics
 */
export const initializeQueueMetrics = (config?: QueueMetricsConfig): QueueMetrics => {
  defaultQueueMetrics = new QueueMetrics(config);
  return defaultQueueMetrics;
};

/**
 * Get queue metrics instance
 */
export const getQueueMetrics = (): QueueMetrics => {
  if (!defaultQueueMetrics) {
    throw new Error('QueueMetrics not initialized. Call initializeQueueMetrics() first.');
  }
  return defaultQueueMetrics;
};

// ============ Kafka Integration Helper ============

/**
 * Create Kafka consumer metrics collector
 *
 * Usage with kafkajs:
 * ```typescript
 * import { Kafka } from 'kafkajs';
 * import { createKafkaMetricsCollector } from '@boilerplate/shared-backend';
 *
 * const kafka = new Kafka({ ... });
 * const consumer = kafka.consumer({ groupId: 'my-group' });
 * const collector = createKafkaMetricsCollector();
 *
 * consumer.on('consumer.fetch', collector.onFetch);
 * consumer.on('consumer.commit_offsets', collector.onCommit);
 * ```
 */
export const createKafkaMetricsCollector = (queueMetrics?: QueueMetrics) => {
  const metrics = queueMetrics || getQueueMetrics();

  return {
    onFetch(_payload: { numberOfBatches: number; duration: number }) {
      // Track fetch metrics - can be extended to track batch sizes
    },

    onCommit(_payload: {
      groupId: string;
      topics: Array<{ topic: string; partitions: Array<{ partition: number; offset: string }> }>;
    }) {
      // Track commit metrics - can be extended to track offsets
    },

    onMessage(topic: string, _groupId: string) {
      metrics.recordConsumed('kafka', topic, 'success');
    },

    onError(topic: string, _groupId: string, error: Error) {
      metrics.recordFailed('kafka', topic, error.name);
    },
  };
};

// ============ RabbitMQ Integration Helper ============

/**
 * Create RabbitMQ metrics collector
 */
export const createRabbitMQMetricsCollector = (queueMetrics?: QueueMetrics) => {
  const metrics = queueMetrics || getQueueMetrics();

  return {
    onPublish(_exchange: string, routingKey: string) {
      metrics.recordProduced('rabbitmq', routingKey);
    },

    onConsume(queue: string) {
      metrics.recordConsumed('rabbitmq', queue, 'success');
    },

    onAck(queue: string) {
      metrics.recordConsumed('rabbitmq', queue, 'success');
    },

    onNack(queue: string, requeue: boolean) {
      if (!requeue) {
        metrics.recordDLQ('rabbitmq', queue, 'nack');
      }
      metrics.recordFailed('rabbitmq', queue, 'nack');
    },
  };
};

// ============ Bull Queue Integration Helper ============

/**
 * Create Bull queue event handlers for metrics
 *
 * Usage:
 * ```typescript
 * import Queue from 'bull';
 * import { attachBullMetrics } from '@boilerplate/shared-backend';
 *
 * const myQueue = new Queue('my-queue');
 * attachBullMetrics(myQueue);
 * ```
 */
export const attachBullMetrics = (
  queue: {
    name: string;
    on: (event: string, handler: (...args: unknown[]) => void) => void;
    getJobCounts: () => Promise<{ waiting: number; active: number; delayed: number }>;
  },
  queueMetrics?: QueueMetrics,
) => {
  const metrics = queueMetrics || getQueueMetrics();
  const queueName = queue.name;

  queue.on('completed', () => {
    metrics.recordConsumed('bull', queueName, 'success');
  });

  queue.on('failed', (_job: unknown, err: unknown) => {
    metrics.recordConsumed('bull', queueName, 'failure');
    const errorName = err instanceof Error ? err.name : 'unknown';
    metrics.recordFailed('bull', queueName, errorName);
  });

  queue.on('stalled', () => {
    metrics.recordFailed('bull', queueName, 'stalled');
  });

  // Periodically update queue size metrics
  const updateQueueSize = async () => {
    try {
      const counts = await queue.getJobCounts();
      metrics.setPendingMessages(counts.waiting + counts.active, queueName);
      metrics.setDelayedMessages(counts.delayed, queueName);
    } catch {
      // Ignore errors during metrics collection
    }
  };

  // Update every 30 seconds
  setInterval(updateQueueSize, 30000);
  updateQueueSize();
};
