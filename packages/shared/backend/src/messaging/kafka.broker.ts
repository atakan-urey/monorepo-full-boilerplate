import {
  Kafka,
  Producer,
  Consumer,
  Admin,
  EachMessagePayload,
  CompressionTypes,
  logLevel,
  SASLOptions,
} from 'kafkajs';
import { createLogger } from '../logger';
import {
  IMessageBroker,
  MessageHandler,
  MessageOptions,
  MessageMetadata,
  SubscribeOptions,
  TopicOptions,
  BrokerConfig,
} from './broker.interface';

const logger = createLogger('kafka');

/**
 * Kafka Message Broker Implementation
 */
export class KafkaBroker implements IMessageBroker {
  private kafka: Kafka;
  private producer: Producer | null = null;
  private consumers: Map<string, Consumer> = new Map();
  private admin: Admin | null = null;
  private connected = false;
  private config: BrokerConfig['kafka'];

  constructor(config: BrokerConfig['kafka']) {
    if (!config) throw new Error('Kafka configuration is required');

    this.config = config;

    const kafkaConfig: ConstructorParameters<typeof Kafka>[0] = {
      clientId: config.clientId || 'app',
      brokers: config.brokers,
      connectionTimeout: config.connectionTimeout || 10000,
      requestTimeout: config.requestTimeout || 30000,
      logLevel: logLevel.ERROR,
      retry: {
        initialRetryTime: 100,
        retries: 8,
      },
    };

    if (config.ssl !== undefined) {
      kafkaConfig.ssl = config.ssl;
    }

    if (config.sasl) {
      kafkaConfig.sasl = config.sasl as SASLOptions;
    }

    this.kafka = new Kafka(kafkaConfig);
  }

  async connect(): Promise<void> {
    if (this.connected) {
      logger.warn('Kafka already connected');
      return;
    }

    try {
      logger.info(`Connecting to Kafka: ${this.config!.brokers.join(', ')}`);

      // Initialize producer
      this.producer = this.kafka.producer({
        allowAutoTopicCreation: true,
        transactionTimeout: 30000,
      });
      await this.producer.connect();

      // Initialize admin
      this.admin = this.kafka.admin();
      await this.admin.connect();

      this.connected = true;
      logger.info('Kafka connection established successfully');
    } catch (error: any) {
      logger.error('Failed to connect to Kafka', { error: error.message });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      // Disconnect all consumers
      for (const [topic, consumer] of this.consumers) {
        await consumer.disconnect();
        logger.info(`Kafka consumer disconnected from ${topic}`);
      }
      this.consumers.clear();

      // Disconnect producer
      if (this.producer) {
        await this.producer.disconnect();
        this.producer = null;
      }

      // Disconnect admin
      if (this.admin) {
        await this.admin.disconnect();
        this.admin = null;
      }

      this.connected = false;
      logger.info('Kafka disconnected successfully');
    } catch (error: any) {
      logger.error('Error disconnecting from Kafka', { error: error.message });
      throw error;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async publish<T>(topic: string, message: T, options?: MessageOptions): Promise<void> {
    if (!this.producer) {
      throw new Error('Kafka producer not initialized. Call connect() first.');
    }

    try {
      const value = typeof message === 'string' ? message : JSON.stringify(message);

      await this.producer.send({
        topic,
        messages: [
          {
            value,
            ...(options?.key ? { key: options.key } : {}),
            ...(options?.partition !== undefined ? { partition: options.partition } : {}),
            ...(options?.headers ? { headers: options.headers } : {}),
          },
        ],
        compression: CompressionTypes.GZIP,
      });

      logger.debug(`Message published to ${topic}`, { key: options?.key });
    } catch (error: any) {
      logger.error(`Failed to publish message to ${topic}`, { error: error.message });
      throw error;
    }
  }

  async publishBatch<T>(
    topic: string,
    messages: Array<{ message: T; options?: MessageOptions }>,
  ): Promise<void> {
    if (!this.producer) {
      throw new Error('Kafka producer not initialized. Call connect() first.');
    }

    try {
      const kafkaMessages = messages.map(({ message, options }) => {
        const value = typeof message === 'string' ? message : JSON.stringify(message);
        return {
          value,
          ...(options?.key ? { key: options.key } : {}),
          ...(options?.partition !== undefined ? { partition: options.partition } : {}),
          ...(options?.headers ? { headers: options.headers } : {}),
        };
      });

      await this.producer.send({
        topic,
        messages: kafkaMessages,
        compression: CompressionTypes.GZIP,
      });

      logger.debug(`Batch of ${messages.length} messages published to ${topic}`);
    } catch (error: any) {
      logger.error(`Failed to publish batch to ${topic}`, { error: error.message });
      throw error;
    }
  }

  async subscribe<T>(
    topic: string,
    handler: MessageHandler<T>,
    options?: SubscribeOptions,
  ): Promise<void> {
    if (this.consumers.has(topic)) {
      logger.warn(`Already subscribed to ${topic}`);
      return;
    }

    try {
      const consumer = this.kafka.consumer({
        groupId: this.config!.groupId || `${this.config!.clientId}-group`,
        sessionTimeout: 30000,
        heartbeatInterval: 3000,
      });

      await consumer.connect();
      await consumer.subscribe({
        topic,
        fromBeginning: options?.fromBeginning ?? false,
      });

      await consumer.run({
        autoCommit: options?.autoCommit ?? true,
        eachMessage: async (payload: EachMessagePayload) => {
          const { topic, partition, message } = payload;

          try {
            const value = message.value?.toString();
            if (!value) return;

            let parsedMessage: T;
            try {
              parsedMessage = JSON.parse(value) as T;
            } catch {
              parsedMessage = value as T;
            }

            const keyStr = message.key?.toString();
            const timestampVal = message.timestamp
              ? new Date(parseInt(message.timestamp))
              : undefined;

            const metadata: MessageMetadata = {
              topic,
              partition,
              offset: message.offset,
              headers: Object.fromEntries(
                Object.entries(message.headers || {}).map(([k, v]) => [k, v?.toString() || '']),
              ),
              ...(keyStr ? { key: keyStr } : {}),
              ...(timestampVal ? { timestamp: timestampVal } : {}),
            };

            await handler(parsedMessage, metadata);
          } catch (error: any) {
            logger.error(`Error processing message from ${topic}`, {
              error: error.message,
              partition,
              offset: message.offset,
            });
          }
        },
      });

      this.consumers.set(topic, consumer);
      logger.info(`Subscribed to Kafka topic: ${topic}`);
    } catch (error: any) {
      logger.error(`Failed to subscribe to ${topic}`, { error: error.message });
      throw error;
    }
  }

  async unsubscribe(topic: string): Promise<void> {
    const consumer = this.consumers.get(topic);
    if (consumer) {
      await consumer.disconnect();
      this.consumers.delete(topic);
      logger.info(`Unsubscribed from Kafka topic: ${topic}`);
    }
  }

  async createTopic(topic: string, options?: TopicOptions): Promise<void> {
    if (!this.admin) {
      throw new Error('Kafka admin not initialized. Call connect() first.');
    }

    try {
      await this.admin.createTopics({
        topics: [
          {
            topic,
            numPartitions: options?.numPartitions || 3,
            replicationFactor: options?.replicationFactor || 1,
          },
        ],
      });
      logger.info(`Kafka topic created: ${topic}`);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        logger.debug(`Kafka topic already exists: ${topic}`);
        return;
      }
      throw error;
    }
  }

  async deleteTopic(topic: string): Promise<void> {
    if (!this.admin) {
      throw new Error('Kafka admin not initialized. Call connect() first.');
    }

    await this.admin.deleteTopics({ topics: [topic] });
    logger.info(`Kafka topic deleted: ${topic}`);
  }

  async healthCheck(): Promise<boolean> {
    if (!this.admin) return false;

    try {
      await this.admin.listTopics();
      return true;
    } catch {
      return false;
    }
  }
}
