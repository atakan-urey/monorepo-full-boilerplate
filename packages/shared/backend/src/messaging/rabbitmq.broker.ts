import amqp, { ChannelModel, Channel, ConsumeMessage } from 'amqplib';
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

const logger = createLogger('rabbitmq');

/**
 * RabbitMQ Message Broker Implementation
 */
export class RabbitMQBroker implements IMessageBroker {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private config: BrokerConfig['rabbitmq'];
  private connected = false;
  private reconnectAttempts = 0;
  private subscriptions: Map<
    string,
    { handler: MessageHandler; options: SubscribeOptions | undefined }
  > = new Map();

  constructor(config: BrokerConfig['rabbitmq']) {
    if (!config) throw new Error('RabbitMQ configuration is required');
    this.config = config;
  }

  async connect(): Promise<void> {
    if (this.connected) {
      logger.warn('RabbitMQ already connected');
      return;
    }

    try {
      logger.info(`Connecting to RabbitMQ: ${this.maskUrl(this.config!.url)}`);

      this.connection = await amqp.connect(this.config!.url, {
        heartbeat: this.config!.heartbeat || 60,
      });

      if (!this.connection) {
        throw new Error('Failed to establish RabbitMQ connection');
      }

      this.channel = await this.connection.createChannel();
      if (!this.channel) {
        throw new Error('Failed to create RabbitMQ channel');
      }

      await this.channel.prefetch(this.config!.prefetch || 10);

      // Handle connection events
      this.connection.on('error', (error) => {
        logger.error('RabbitMQ connection error', { error: error.message });
      });

      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed');
        this.connected = false;
        this.scheduleReconnect();
      });

      this.connected = true;
      this.reconnectAttempts = 0;
      logger.info('RabbitMQ connection established successfully');
    } catch (error: any) {
      logger.error('Failed to connect to RabbitMQ', { error: error.message });
      throw error;
    }
  }

  private maskUrl(url: string): string {
    return url.replace(/:\/\/([^:]+):([^@]+)@/, '://***:***@');
  }

  private scheduleReconnect(): void {
    const maxAttempts = this.config!.maxReconnectAttempts || 10;
    const interval = this.config!.reconnectInterval || 5000;

    if (this.reconnectAttempts >= maxAttempts) {
      logger.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    logger.info(
      `Scheduling RabbitMQ reconnect in ${interval}ms (attempt ${this.reconnectAttempts}/${maxAttempts})`,
    );

    setTimeout(async () => {
      try {
        await this.connect();
        // Restore subscriptions after reconnect
        for (const [queue, { handler, options }] of this.subscriptions) {
          await this.subscribe(queue, handler, options);
        }
      } catch (error: any) {
        logger.error('Reconnection failed', { error: error.message });
      }
    }, interval);
  }

  async disconnect(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }

      if (this.connection) {
        await this.connection.close();
        this.connection = null;
      }

      this.connected = false;
      this.subscriptions.clear();
      logger.info('RabbitMQ disconnected successfully');
    } catch (error: any) {
      logger.error('Error disconnecting from RabbitMQ', { error: error.message });
      throw error;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async publish<T>(queue: string, message: T, options?: MessageOptions): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized. Call connect() first.');
    }

    try {
      // Ensure queue exists
      await this.channel.assertQueue(queue, { durable: true });

      const content = Buffer.from(typeof message === 'string' ? message : JSON.stringify(message));

      const publishOptions: amqp.Options.Publish = {
        persistent: options?.persistent ?? true,
        priority: options?.priority,
        expiration: options?.expiration,
        correlationId: options?.correlationId,
        replyTo: options?.replyTo,
        headers: options?.headers,
        timestamp: Date.now(),
      };

      // Handle delayed messages
      if (options?.delay) {
        // Use delayed message exchange if available
        const delayExchange = `${queue}.delayed`;
        await this.channel.assertExchange(delayExchange, 'x-delayed-message', {
          durable: true,
          arguments: { 'x-delayed-type': 'direct' },
        });
        await this.channel.bindQueue(queue, delayExchange, queue);

        publishOptions.headers = {
          ...publishOptions.headers,
          'x-delay': options.delay,
        };

        this.channel.publish(delayExchange, queue, content, publishOptions);
      } else {
        this.channel.sendToQueue(queue, content, publishOptions);
      }

      logger.debug(`Message published to queue: ${queue}`);
    } catch (error: any) {
      logger.error(`Failed to publish message to ${queue}`, { error: error.message });
      throw error;
    }
  }

  async publishBatch<T>(
    queue: string,
    messages: Array<{ message: T; options?: MessageOptions }>,
  ): Promise<void> {
    // RabbitMQ doesn't have native batch support, so we publish sequentially
    for (const { message, options } of messages) {
      await this.publish(queue, message, options);
    }
    logger.debug(`Batch of ${messages.length} messages published to ${queue}`);
  }

  async subscribe<T>(
    queue: string,
    handler: MessageHandler<T>,
    options?: SubscribeOptions,
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized. Call connect() first.');
    }

    try {
      const queueOptions: amqp.Options.AssertQueue = {
        durable: options?.durable ?? true,
        exclusive: options?.exclusive ?? false,
        autoDelete: options?.autoDelete ?? false,
        arguments: {},
      };

      // Dead letter queue setup
      if (options?.deadLetterExchange) {
        queueOptions.arguments!['x-dead-letter-exchange'] = options.deadLetterExchange;
        if (options.deadLetterRoutingKey) {
          queueOptions.arguments!['x-dead-letter-routing-key'] = options.deadLetterRoutingKey;
        }
      }

      if (options?.messageTtl) {
        queueOptions.arguments!['x-message-ttl'] = options.messageTtl;
      }

      if (options?.maxLength) {
        queueOptions.arguments!['x-max-length'] = options.maxLength;
      }

      await this.channel.assertQueue(queue, queueOptions);

      // Store subscription for reconnection
      this.subscriptions.set(queue, { handler: handler as MessageHandler, options });

      await this.channel.consume(
        queue,
        async (msg: ConsumeMessage | null) => {
          if (!msg) return;

          try {
            const content = msg.content.toString();
            let parsedMessage: T;

            try {
              parsedMessage = JSON.parse(content) as T;
            } catch {
              parsedMessage = content as T;
            }

            const metadata: MessageMetadata = {
              queue,
              headers: msg.properties.headers as Record<string, string>,
              ...(msg.properties.timestamp
                ? { timestamp: new Date(msg.properties.timestamp) }
                : {}),
              deliveryTag: msg.fields.deliveryTag,
              redelivered: msg.fields.redelivered,
            };

            await handler(parsedMessage, metadata);
            this.channel?.ack(msg);
          } catch (error: any) {
            logger.error(`Error processing message from ${queue}`, {
              error: error.message,
            });
            // Reject and requeue the message
            this.channel?.nack(msg, false, true);
          }
        },
        { noAck: false },
      );

      logger.info(`Subscribed to RabbitMQ queue: ${queue}`);
    } catch (error: any) {
      logger.error(`Failed to subscribe to ${queue}`, { error: error.message });
      throw error;
    }
  }

  async unsubscribe(queue: string): Promise<void> {
    if (!this.channel) return;

    try {
      await this.channel.cancel(queue);
      this.subscriptions.delete(queue);
      logger.info(`Unsubscribed from RabbitMQ queue: ${queue}`);
    } catch (error: any) {
      logger.error(`Failed to unsubscribe from ${queue}`, { error: error.message });
    }
  }

  async createTopic(exchange: string, options?: TopicOptions): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized. Call connect() first.');
    }

    await this.channel.assertExchange(exchange, 'topic', {
      durable: options?.durable ?? true,
      autoDelete: options?.autoDelete ?? false,
      alternateExchange: options?.alternateExchange,
    });

    logger.info(`RabbitMQ exchange created: ${exchange}`);
  }

  async deleteTopic(exchange: string): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized. Call connect() first.');
    }

    await this.channel.deleteExchange(exchange);
    logger.info(`RabbitMQ exchange deleted: ${exchange}`);
  }

  async healthCheck(): Promise<boolean> {
    if (!this.channel) return false;

    try {
      await this.channel.checkQueue('health-check-temp');
      return true;
    } catch {
      // Queue doesn't exist is fine, connection is still healthy
      return this.connected;
    }
  }

  // ============ RabbitMQ-specific methods ============

  /**
   * Publish to exchange with routing key
   */
  async publishToExchange<T>(
    exchange: string,
    routingKey: string,
    message: T,
    options?: MessageOptions,
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized. Call connect() first.');
    }

    const content = Buffer.from(typeof message === 'string' ? message : JSON.stringify(message));

    this.channel.publish(exchange, routingKey, content, {
      persistent: options?.persistent ?? true,
      headers: options?.headers,
    });

    logger.debug(`Message published to exchange: ${exchange}, routing key: ${routingKey}`);
  }

  /**
   * Bind queue to exchange
   */
  async bindQueue(queue: string, exchange: string, routingKey: string): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized. Call connect() first.');
    }

    await this.channel.assertQueue(queue, { durable: true });
    await this.channel.bindQueue(queue, exchange, routingKey);
    logger.info(`Queue ${queue} bound to exchange ${exchange} with key ${routingKey}`);
  }
}
