/**
 * Kafka Test Helper
 *
 * Utilities for testing Kafka-based event-driven systems.
 * Provides easy topic management, event publishing, and consumption.
 */

import {
  Kafka,
  Producer,
  Consumer,
  Admin,
  EachMessagePayload,
  KafkaMessage,
  CompressionTypes,
} from 'kafkajs';

export interface KafkaTestHelperConfig {
  brokers: string[];
  clientId?: string;
  connectionTimeout?: number;
  requestTimeout?: number;
}

export interface PublishOptions {
  key?: string;
  headers?: Record<string, string>;
  partition?: number;
  timestamp?: string;
}

export interface ConsumeOptions {
  fromBeginning?: boolean;
  groupId?: string;
}

export interface WaitForEventOptions<T> {
  timeout?: number;
  fromBeginning?: boolean;
  groupId?: string;
  predicate?: (event: T) => boolean;
}

/**
 * Helper class for Kafka integration testing
 *
 * @example
 * ```typescript
 * const kafka = new KafkaTestHelper({
 *   brokers: ['localhost:9092']
 * });
 *
 * await kafka.connect();
 *
 * // Create topic for test
 * await kafka.createTopic('user.events');
 *
 * // Publish an event
 * await kafka.publishEvent('user.events', { type: 'USER_CREATED', userId: '123' });
 *
 * // Wait for event to be processed
 * const event = await kafka.waitForEvent('user.events', e => e.userId === '123');
 *
 * // Cleanup
 * await kafka.deleteTopic('user.events');
 * await kafka.disconnect();
 * ```
 */
export class KafkaTestHelper {
  private kafka: Kafka;
  private producer: Producer | null = null;
  private consumers: Map<string, Consumer> = new Map();
  private admin: Admin | null = null;
  private config: Required<KafkaTestHelperConfig>;

  constructor(config: KafkaTestHelperConfig) {
    this.config = {
      clientId: 'kafka-test-helper',
      connectionTimeout: 10000,
      requestTimeout: 30000,
      ...config,
    };

    this.kafka = new Kafka({
      clientId: this.config.clientId,
      brokers: this.config.brokers,
      connectionTimeout: this.config.connectionTimeout,
      requestTimeout: this.config.requestTimeout,
      retry: {
        initialRetryTime: 100,
        retries: 5,
      },
    });
  }

  /**
   * Connect producer and admin
   */
  async connect(): Promise<void> {
    this.producer = this.kafka.producer();
    this.admin = this.kafka.admin();

    await Promise.all([this.producer.connect(), this.admin.connect()]);
  }

  /**
   * Disconnect all clients
   */
  async disconnect(): Promise<void> {
    const disconnectPromises: Promise<void>[] = [];

    if (this.producer) {
      disconnectPromises.push(this.producer.disconnect());
    }

    if (this.admin) {
      disconnectPromises.push(this.admin.disconnect());
    }

    for (const consumer of this.consumers.values()) {
      disconnectPromises.push(consumer.disconnect());
    }

    await Promise.all(disconnectPromises);

    this.producer = null;
    this.admin = null;
    this.consumers.clear();
  }

  // ============ Topic Management ============

  /**
   * Create a topic
   */
  async createTopic(
    name: string,
    options: { partitions?: number; replicationFactor?: number } = {},
  ): Promise<void> {
    if (!this.admin) throw new Error('Not connected. Call connect() first.');

    const { partitions = 1, replicationFactor = 1 } = options;

    const topics = await this.admin.listTopics();
    if (!topics.includes(name)) {
      await this.admin.createTopics({
        topics: [
          {
            topic: name,
            numPartitions: partitions,
            replicationFactor,
          },
        ],
        waitForLeaders: true,
      });
    }
  }

  /**
   * Delete a topic
   */
  async deleteTopic(name: string): Promise<void> {
    if (!this.admin) throw new Error('Not connected. Call connect() first.');

    const topics = await this.admin.listTopics();
    if (topics.includes(name)) {
      await this.admin.deleteTopics({ topics: [name] });
    }
  }

  /**
   * List all topics
   */
  async listTopics(): Promise<string[]> {
    if (!this.admin) throw new Error('Not connected. Call connect() first.');
    return this.admin.listTopics();
  }

  /**
   * Check if topic exists
   */
  async topicExists(name: string): Promise<boolean> {
    const topics = await this.listTopics();
    return topics.includes(name);
  }

  // ============ Event Publishing ============

  /**
   * Publish a single event
   */
  async publishEvent<T>(topic: string, event: T, options: PublishOptions = {}): Promise<void> {
    if (!this.producer) throw new Error('Not connected. Call connect() first.');

    const { key, headers, partition, timestamp } = options;

    await this.producer.send({
      topic,
      messages: [
        {
          key: key || null,
          value: JSON.stringify(event),
          headers: headers
            ? Object.fromEntries(Object.entries(headers).map(([k, v]) => [k, Buffer.from(v)]))
            : undefined,
          partition,
          timestamp,
        },
      ],
    });
  }

  /**
   * Publish multiple events in a batch
   */
  async publishBatch<T>(
    topic: string,
    events: Array<{ event: T; options?: PublishOptions }>,
  ): Promise<void> {
    if (!this.producer) throw new Error('Not connected. Call connect() first.');

    const messages = events.map(({ event, options = {} }) => ({
      key: options.key || null,
      value: JSON.stringify(event),
      headers: options.headers
        ? Object.fromEntries(Object.entries(options.headers).map(([k, v]) => [k, Buffer.from(v)]))
        : undefined,
      partition: options.partition,
      timestamp: options.timestamp,
    }));

    await this.producer.send({
      topic,
      messages,
      compression: CompressionTypes.GZIP,
    });
  }

  /**
   * Publish events to multiple topics
   */
  async publishToMultipleTopics<T>(
    messages: Array<{ topic: string; event: T; options?: PublishOptions }>,
  ): Promise<void> {
    if (!this.producer) throw new Error('Not connected. Call connect() first.');

    await this.producer.sendBatch({
      topicMessages: messages.map(({ topic, event, options = {} }) => ({
        topic,
        messages: [
          {
            key: options.key || null,
            value: JSON.stringify(event),
            headers: options.headers
              ? Object.fromEntries(
                  Object.entries(options.headers).map(([k, v]) => [k, Buffer.from(v)]),
                )
              : undefined,
          },
        ],
      })),
    });
  }

  // ============ Event Consumption ============

  /**
   * Wait for a specific event matching predicate
   */
  async waitForEvent<T>(
    topic: string,
    predicate: (event: T) => boolean,
    options: Omit<WaitForEventOptions<T>, 'predicate'> = {},
  ): Promise<T> {
    const { timeout = 10000, fromBeginning = false, groupId } = options;
    const consumerGroupId = groupId || `test-consumer-${Date.now()}-${Math.random()}`;

    const consumer = this.kafka.consumer({ groupId: consumerGroupId });
    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning });

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(async () => {
        await consumer.disconnect();
        reject(new Error(`Timeout waiting for event on topic ${topic} after ${timeout}ms`));
      }, timeout);

      consumer.run({
        eachMessage: async ({ message }: EachMessagePayload) => {
          try {
            const event = JSON.parse(message.value?.toString() || '{}') as T;
            if (predicate(event)) {
              clearTimeout(timer);
              await consumer.disconnect();
              resolve(event);
            }
          } catch {
            // Continue if parsing fails
          }
        },
      });
    });
  }

  /**
   * Wait for multiple events
   */
  async waitForEvents<T>(
    topic: string,
    count: number,
    options: Omit<WaitForEventOptions<T>, 'predicate'> = {},
  ): Promise<T[]> {
    const { timeout = 10000, fromBeginning = false, groupId } = options;
    const consumerGroupId = groupId || `test-consumer-${Date.now()}-${Math.random()}`;

    const consumer = this.kafka.consumer({ groupId: consumerGroupId });
    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning });

    const events: T[] = [];

    return new Promise<T[]>((resolve, reject) => {
      const timer = setTimeout(async () => {
        await consumer.disconnect();
        reject(
          new Error(
            `Timeout waiting for ${count} events on topic ${topic}. Received ${events.length}`,
          ),
        );
      }, timeout);

      consumer.run({
        eachMessage: async ({ message }: EachMessagePayload) => {
          try {
            const event = JSON.parse(message.value?.toString() || '{}') as T;
            events.push(event);
            if (events.length >= count) {
              clearTimeout(timer);
              await consumer.disconnect();
              resolve(events);
            }
          } catch {
            // Continue if parsing fails
          }
        },
      });
    });
  }

  /**
   * Consume all available events (non-blocking)
   */
  async consumeAll<T>(topic: string, options: ConsumeOptions = {}): Promise<T[]> {
    const { fromBeginning = true, groupId } = options;
    const consumerGroupId = groupId || `test-consumer-${Date.now()}-${Math.random()}`;

    const consumer = this.kafka.consumer({ groupId: consumerGroupId });
    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning });

    const events: T[] = [];
    let lastMessageTime = Date.now();
    const idleTimeout = 2000; // Stop after 2 seconds of no messages

    return new Promise<T[]>((resolve) => {
      const checkIdle = setInterval(async () => {
        if (Date.now() - lastMessageTime > idleTimeout) {
          clearInterval(checkIdle);
          await consumer.disconnect();
          resolve(events);
        }
      }, 500);

      consumer.run({
        eachMessage: async ({ message }: EachMessagePayload) => {
          lastMessageTime = Date.now();
          try {
            const event = JSON.parse(message.value?.toString() || '{}') as T;
            events.push(event);
          } catch {
            // Continue if parsing fails
          }
        },
      });
    });
  }

  // ============ Utilities ============

  /**
   * Clear all messages from a topic (by recreating it)
   */
  async clearTopic(name: string): Promise<void> {
    if (!this.admin) throw new Error('Not connected. Call connect() first.');

    const topics = await this.admin.listTopics();
    if (topics.includes(name)) {
      // Get topic config before deleting
      const metadata = await this.admin.fetchTopicMetadata({ topics: [name] });
      const partitions = metadata.topics[0]?.partitions.length || 1;

      await this.admin.deleteTopics({ topics: [name] });

      // Wait for deletion
      await new Promise((r) => setTimeout(r, 1000));

      // Recreate
      await this.admin.createTopics({
        topics: [{ topic: name, numPartitions: partitions, replicationFactor: 1 }],
      });
    }
  }

  /**
   * Get topic offsets
   */
  async getTopicOffsets(topic: string): Promise<Array<{ partition: number; offset: string }>> {
    if (!this.admin) throw new Error('Not connected. Call connect() first.');

    const offsets = await this.admin.fetchTopicOffsets(topic);
    return offsets.map((o) => ({ partition: o.partition, offset: o.offset }));
  }

  /**
   * Get consumer group offsets
   */
  async getConsumerGroupOffsets(
    groupId: string,
    topic: string,
  ): Promise<Array<{ partition: number; offset: string }>> {
    if (!this.admin) throw new Error('Not connected. Call connect() first.');

    const offsets = await this.admin.fetchOffsets({ groupId, topics: [topic] });
    return offsets[0]?.partitions.map((p) => ({ partition: p.partition, offset: p.offset })) || [];
  }

  /**
   * Parse Kafka message
   */
  static parseMessage<T>(message: KafkaMessage): {
    event: T;
    headers: Record<string, string>;
    key: string | null;
    timestamp: string | null;
  } {
    const event = JSON.parse(message.value?.toString() || '{}') as T;
    const headers: Record<string, string> = {};

    if (message.headers) {
      for (const [key, value] of Object.entries(message.headers)) {
        if (value) {
          headers[key] = value.toString();
        }
      }
    }

    return {
      event,
      headers,
      key: message.key?.toString() || null,
      timestamp: message.timestamp || null,
    };
  }
}

export default KafkaTestHelper;
