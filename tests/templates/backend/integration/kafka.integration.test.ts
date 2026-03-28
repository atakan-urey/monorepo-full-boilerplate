/**
 * Kafka Integration Test Example
 *
 * Tests for Kafka producer/consumer using Testcontainers
 */

import { Kafka, Producer, Consumer, EachMessagePayload } from 'kafkajs';

describe('Kafka Integration Tests', () => {
  let kafka: Kafka;
  let producer: Producer;
  let consumer: Consumer;

  const topic = 'test-topic';
  const groupId = 'test-group';

  beforeAll(async () => {
    const brokers = process.env.KAFKA_BROKERS?.split(',') || ['localhost:9092'];

    kafka = new Kafka({
      clientId: 'test-client',
      brokers,
      retry: {
        initialRetryTime: 100,
        retries: 5,
      },
    });

    producer = kafka.producer();
    consumer = kafka.consumer({ groupId });

    await producer.connect();
    await consumer.connect();

    // Create topic if not exists
    const admin = kafka.admin();
    await admin.connect();
    const topics = await admin.listTopics();
    if (!topics.includes(topic)) {
      await admin.createTopics({
        topics: [{ topic, numPartitions: 1, replicationFactor: 1 }],
      });
    }
    await admin.disconnect();
  }, 60000);

  afterAll(async () => {
    await producer?.disconnect();
    await consumer?.disconnect();
  });

  describe('Producer', () => {
    it('should produce a message successfully', async () => {
      const message = {
        key: 'test-key',
        value: JSON.stringify({ userId: '123', action: 'signup' }),
      };

      const result = await producer.send({
        topic,
        messages: [message],
      });

      expect(result).toBeDefined();
      expect(result[0].partition).toBeDefined();
      expect(result[0].errorCode).toBe(0);
    });

    it('should produce multiple messages in batch', async () => {
      const messages = [
        { key: 'key-1', value: JSON.stringify({ id: 1 }) },
        { key: 'key-2', value: JSON.stringify({ id: 2 }) },
        { key: 'key-3', value: JSON.stringify({ id: 3 }) },
      ];

      const result = await producer.send({
        topic,
        messages,
      });

      expect(result[0].errorCode).toBe(0);
    });
  });

  describe('Consumer', () => {
    it('should consume messages from topic', async () => {
      const receivedMessages: EachMessagePayload[] = [];
      const testMessage = { test: true, timestamp: Date.now() };

      await consumer.subscribe({ topic, fromBeginning: false });

      const consumePromise = new Promise<void>((resolve) => {
        consumer.run({
          eachMessage: async (payload) => {
            receivedMessages.push(payload);
            if (receivedMessages.length >= 1) {
              resolve();
            }
          },
        });
      });

      // Wait for consumer to be ready
      await new Promise((r) => setTimeout(r, 1000));

      // Produce a message
      await producer.send({
        topic,
        messages: [{ value: JSON.stringify(testMessage) }],
      });

      // Wait for message to be consumed (with timeout)
      await Promise.race([
        consumePromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000)),
      ]);

      expect(receivedMessages.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe('Message Processing', () => {
    it('should handle JSON messages correctly', async () => {
      const eventData = {
        eventType: 'user.created',
        payload: {
          userId: 'user-123',
          email: 'test@example.com',
          createdAt: new Date().toISOString(),
        },
      };

      const result = await producer.send({
        topic,
        messages: [
          {
            key: eventData.payload.userId,
            value: JSON.stringify(eventData),
            headers: {
              'event-type': eventData.eventType,
              'correlation-id': 'test-correlation-123',
            },
          },
        ],
      });

      expect(result[0].errorCode).toBe(0);
    });

    it('should handle message with headers', async () => {
      const result = await producer.send({
        topic,
        messages: [
          {
            value: 'test message',
            headers: {
              'x-trace-id': 'trace-123',
              'x-source': 'integration-test',
            },
          },
        ],
      });

      expect(result[0].errorCode).toBe(0);
    });
  });
});

/**
 * Kafka Test Utilities
 */
export class KafkaTestHelper {
  private kafka: Kafka;

  constructor(brokers: string[]) {
    this.kafka = new Kafka({
      clientId: 'test-helper',
      brokers,
    });
  }

  async createTopic(topic: string, partitions: number = 1): Promise<void> {
    const admin = this.kafka.admin();
    await admin.connect();
    await admin.createTopics({
      topics: [{ topic, numPartitions: partitions, replicationFactor: 1 }],
    });
    await admin.disconnect();
  }

  async deleteTopic(topic: string): Promise<void> {
    const admin = this.kafka.admin();
    await admin.connect();
    await admin.deleteTopics({ topics: [topic] });
    await admin.disconnect();
  }

  async waitForMessages(
    topic: string,
    groupId: string,
    expectedCount: number,
    timeoutMs: number = 10000,
  ): Promise<any[]> {
    const consumer = this.kafka.consumer({ groupId });
    const messages: any[] = [];

    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning: true });

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(async () => {
        await consumer.disconnect();
        reject(new Error(`Timeout waiting for ${expectedCount} messages`));
      }, timeoutMs);

      consumer.run({
        eachMessage: async ({ message }) => {
          messages.push(JSON.parse(message.value?.toString() || '{}'));
          if (messages.length >= expectedCount) {
            clearTimeout(timeout);
            await consumer.disconnect();
            resolve(messages);
          }
        },
      });
    });
  }
}
