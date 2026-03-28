/**
 * Kafka Testcontainer Setup
 *
 * Provides Kafka container for integration tests
 */

import { KafkaContainer, StartedKafkaContainer } from '@testcontainers/kafka';
import { Kafka, Producer, Consumer, Admin } from 'kafkajs';

export interface KafkaTestConfig {
  image?: string;
}

export class KafkaTestContainer {
  private container: StartedKafkaContainer | null = null;
  private kafka: Kafka | null = null;
  private producer: Producer | null = null;
  private consumers: Consumer[] = [];
  private config: Required<KafkaTestConfig>;

  constructor(config: KafkaTestConfig = {}) {
    this.config = {
      image: config.image || 'confluentinc/cp-kafka:7.4.0',
    };
  }

  async start(): Promise<void> {
    console.log('📨 Starting Kafka container...');

    this.container = await new KafkaContainer(this.config.image).withReuse().start();

    console.log('✅ Kafka container started');
  }

  async stop(): Promise<void> {
    // Disconnect all consumers
    for (const consumer of this.consumers) {
      await consumer.disconnect();
    }
    this.consumers = [];

    // Disconnect producer
    if (this.producer) {
      await this.producer.disconnect();
      this.producer = null;
    }

    if (this.container) {
      console.log('🛑 Stopping Kafka container...');
      await this.container.stop();
      this.container = null;
      console.log('✅ Kafka container stopped');
    }
  }

  getBrokers(): string[] {
    if (!this.container) {
      throw new Error('Kafka container not started. Call start() first.');
    }
    return [`${this.container.getHost()}:${this.container.getMappedPort(9093)}`];
  }

  getKafka(clientId = 'test-client'): Kafka {
    if (!this.container) {
      throw new Error('Kafka container not started. Call start() first.');
    }

    if (!this.kafka) {
      this.kafka = new Kafka({
        clientId,
        brokers: this.getBrokers(),
      });
    }

    return this.kafka;
  }

  async getProducer(): Promise<Producer> {
    if (!this.producer) {
      const kafka = this.getKafka();
      this.producer = kafka.producer();
      await this.producer.connect();
    }

    return this.producer;
  }

  async createConsumer(groupId: string): Promise<Consumer> {
    const kafka = this.getKafka();
    const consumer = kafka.consumer({ groupId });
    await consumer.connect();
    this.consumers.push(consumer);
    return consumer;
  }

  async createTopics(topics: string[]): Promise<void> {
    const kafka = this.getKafka();
    const admin: Admin = kafka.admin();
    await admin.connect();

    await admin.createTopics({
      topics: topics.map((topic) => ({
        topic,
        numPartitions: 1,
        replicationFactor: 1,
      })),
    });

    await admin.disconnect();
  }
}

// Singleton instances
let kafkaContainer: KafkaTestContainer | null = null;

export const setupKafka = async (config?: KafkaTestConfig): Promise<KafkaTestContainer> => {
  if (!kafkaContainer) {
    kafkaContainer = new KafkaTestContainer(config);
    await kafkaContainer.start();
  }
  return kafkaContainer;
};

export const teardownKafka = async (): Promise<void> => {
  if (kafkaContainer) {
    await kafkaContainer.stop();
    kafkaContainer = null;
  }
};

export const getKafkaContainer = (): KafkaTestContainer | null => {
  return kafkaContainer;
};
