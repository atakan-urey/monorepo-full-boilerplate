/**
 * Message Broker Interface
 * Common interface for all message brokers (Kafka, RabbitMQ, etc.)
 */

export interface MessageOptions {
  // Kafka options
  key?: string;
  partition?: number;
  headers?: Record<string, string>;

  // RabbitMQ options
  persistent?: boolean;
  priority?: number;
  expiration?: string;
  correlationId?: string;
  replyTo?: string;

  // Common options
  delay?: number; // Delayed message delivery (ms)
}

export interface MessageHandler<T = unknown> {
  (message: T, metadata?: MessageMetadata): Promise<void> | void;
}

export interface MessageMetadata {
  topic?: string;
  queue?: string;
  partition?: number;
  offset?: string;
  key?: string;
  headers?: Record<string, string>;
  timestamp?: Date;
  deliveryTag?: number;
  redelivered?: boolean;

}

export interface BrokerConfig {
  type: 'kafka' | 'rabbitmq';

  kafka?: {
    brokers: string[];
    clientId?: string;
    groupId?: string;
    ssl?: boolean;
    sasl?: {
      mechanism: 'plain' | 'scram-sha-256' | 'scram-sha-512';
      username: string;
      password: string;
    };
    connectionTimeout?: number;
    requestTimeout?: number;
  };

  rabbitmq?: {
    url: string;
    heartbeat?: number;
    prefetch?: number;
    reconnectInterval?: number;
    maxReconnectAttempts?: number;
  };

}

export interface IMessageBroker {
  /**
   * Connect to the message broker
   */
  connect(): Promise<void>;

  /**
   * Disconnect from the message broker
   */
  disconnect(): Promise<void>;

  /**
   * Check if connected
   */
  isConnected(): boolean;

  /**
   * Publish a message to a topic/queue
   */
  publish<T>(topicOrQueue: string, message: T, options?: MessageOptions): Promise<void>;

  /**
   * Publish multiple messages in batch
   */
  publishBatch<T>(
    topicOrQueue: string,
    messages: Array<{ message: T; options?: MessageOptions }>,
  ): Promise<void>;

  /**
   * Subscribe to a topic/queue
   */
  subscribe<T>(
    topicOrQueue: string,
    handler: MessageHandler<T>,
    options?: SubscribeOptions,
  ): Promise<void>;

  /**
   * Unsubscribe from a topic/queue
   */
  unsubscribe(topicOrQueue: string): Promise<void>;

  /**
   * Create a topic/queue if it doesn't exist
   */
  createTopic?(topic: string, options?: TopicOptions): Promise<void>;

  /**
   * Delete a topic/queue
   */
  deleteTopic?(topic: string): Promise<void>;

  /**
   * Health check
   */
  healthCheck(): Promise<boolean>;
}

export interface SubscribeOptions {
  // Kafka options
  fromBeginning?: boolean;
  autoCommit?: boolean;

  // RabbitMQ options
  durable?: boolean;
  exclusive?: boolean;
  autoDelete?: boolean;
  deadLetterExchange?: string;
  deadLetterRoutingKey?: string;
  messageTtl?: number;
  maxLength?: number;

  // Common options
  concurrency?: number;
}

export interface TopicOptions {
  // Kafka options
  numPartitions?: number;
  replicationFactor?: number;

  // RabbitMQ options
  durable?: boolean;
  autoDelete?: boolean;
  alternateExchange?: string;

}
