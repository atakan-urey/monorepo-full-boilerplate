import { IMessageBroker, BrokerConfig } from './broker.interface';
import { KafkaBroker } from './kafka.broker';
import { RabbitMQBroker } from './rabbitmq.broker';
import { createLogger } from '../logger';

const logger = createLogger('message-broker');

/**
 * Message Broker Factory
 * Creates appropriate message broker instance based on configuration
 */
export class MessageBrokerFactory {
  /**
   * Create a message broker instance from config
   */
  static create(config: BrokerConfig): IMessageBroker {
    switch (config.type) {
      case 'kafka':
        if (!config.kafka) {
          throw new Error('Kafka configuration is required for kafka broker type');
        }
        return new KafkaBroker(config.kafka);

      case 'rabbitmq':
        if (!config.rabbitmq) {
          throw new Error('RabbitMQ configuration is required for rabbitmq broker type');
        }
        return new RabbitMQBroker(config.rabbitmq);

      default:
        throw new Error(`Unsupported broker type: ${config.type}`);
    }
  }

  /**
   * Create a message broker from environment variables
   */
  static createFromEnv(): IMessageBroker {
    const brokerType = process.env['MESSAGE_BROKER_TYPE'] || 'kafka';

    if (brokerType === 'rabbitmq') {
      const url = process.env['RABBITMQ_URL'];
      if (!url) {
        throw new Error('RABBITMQ_URL environment variable is required');
      }

      return new RabbitMQBroker({
        url,
        heartbeat: parseInt(process.env['RABBITMQ_HEARTBEAT'] || '60', 10),
        prefetch: parseInt(process.env['RABBITMQ_PREFETCH'] || '10', 10),
      });
    }

    // Default to Kafka
    const brokersStr = process.env['KAFKA_BROKERS'];
    const brokers = brokersStr?.split(',');
    if (!brokers || brokers.length === 0) {
      throw new Error('KAFKA_BROKERS environment variable is required');
    }

    const clientId = process.env['KAFKA_CLIENT_ID'];
    const groupId = process.env['KAFKA_GROUP_ID'];

    if (!clientId || !groupId) {
      throw new Error('KAFKA_CLIENT_ID and KAFKA_GROUP_ID are required');
    }

    const config: BrokerConfig = {
      type: 'kafka',
      kafka: {
        brokers,
        clientId,
        groupId,
        ssl: process.env['KAFKA_SSL'] === 'true',
      },
    };

    // Add SASL if credentials are provided
    const saslUsername = process.env['KAFKA_SASL_USERNAME'];
    const saslPassword = process.env['KAFKA_SASL_PASSWORD'];
    if (saslUsername && saslPassword) {
      config.kafka!.sasl = {
        mechanism:
          (process.env['KAFKA_SASL_MECHANISM'] as 'plain' | 'scram-sha-256' | 'scram-sha-512') ||
          'plain',
        username: saslUsername,
        password: saslPassword,
      };
    }

    return new KafkaBroker(config.kafka);
  }
}

// ============ Singleton Management ============

let messageBrokerInstance: IMessageBroker | null = null;

/**
 * Get or create the singleton message broker instance
 */
export function getMessageBroker(): IMessageBroker {
  if (!messageBrokerInstance) {
    messageBrokerInstance = MessageBrokerFactory.createFromEnv();
  }
  return messageBrokerInstance;
}

/**
 * Create a new message broker instance (non-singleton)
 * Useful for testing or multiple broker connections
 */
export function createMessageBroker(config?: BrokerConfig): IMessageBroker {
  if (config) {
    return MessageBrokerFactory.create(config);
  }
  return MessageBrokerFactory.createFromEnv();
}

/**
 * Initialize and connect the singleton broker
 */
export async function initializeMessageBroker(config?: BrokerConfig): Promise<IMessageBroker> {
  const broker = config ? MessageBrokerFactory.create(config) : getMessageBroker();
  await broker.connect();
  messageBrokerInstance = broker;
  return broker;
}

/**
 * Disconnect and clean up the singleton broker
 */
export async function closeMessageBroker(): Promise<void> {
  if (messageBrokerInstance) {
    await messageBrokerInstance.disconnect();
    messageBrokerInstance = null;
    logger.info('Message broker closed');
  }
}
