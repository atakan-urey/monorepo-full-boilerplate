# Message Broker Factory Pattern

> **Update (2026-03):** Google Cloud Pub/Sub implementation removed. Factory now supports Kafka and RabbitMQ only.

- **Status:** Accepted
- **Date:** 2024-01-03
- **Decision Makers:** Platform Team
- **Consulted:** Backend Team, DevOps Team
- **Informed:** All Engineering

## Context and Problem Statement

Our applications need to communicate asynchronously using message queues. Different projects may use different message brokers (Kafka, RabbitMQ). How do we abstract the broker implementation while maintaining a consistent API?

## Decision Drivers

- **Broker Agnostic:** Switch brokers without changing application code
- **Consistent API:** Same interface regardless of underlying broker
- **Type Safety:** Typed messages and topics
- **Observability:** Built-in metrics and logging
- **Reliability:** Proper error handling and retries

## Considered Options

1. **Factory Pattern with Interface Abstraction**
2. **Direct SDK Usage**
3. **Third-party Abstraction Libraries**
4. **Custom Event Bus**

## Decision Outcome

**Chosen option:** "Factory Pattern with Interface Abstraction", because it provides maximum flexibility while maintaining a clean, testable API.

### Consequences

**Good:**

- Easy to switch brokers per environment
- Testable with mock implementations
- Consistent API across projects
- Encapsulated configuration

**Bad:**

- Cannot use broker-specific advanced features directly
- Abstraction overhead
- Must maintain multiple implementations

**Neutral:**

- Requires careful interface design

## Validation

- Verify broker switching works (staging: RabbitMQ, prod: Kafka)
- Measure message throughput (target: > 1000 msg/sec)
- Test failover scenarios
- Confirm metrics are collected

## Pros and Cons of the Options

### Factory Pattern with Interface Abstraction

```typescript
// Interface
interface MessageBroker {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  produce<T>(topic: string, message: T): Promise<void>;
  subscribe<T>(topic: string, handler: (message: T) => Promise<void>): Promise<void>;
}

// Factory
class MessageBrokerFactory {
  static create(type: 'kafka' | 'rabbitmq', config: Config): MessageBroker {
    switch (type) {
      case 'kafka':
        return new KafkaBroker(config);
      case 'rabbitmq':
        return new RabbitMQBroker(config);
    }
  }
}

// Usage
const broker = MessageBrokerFactory.create('kafka', config);
await broker.connect();
await broker.produce('users.created', { userId: '123', email: 'test@example.com' });
```

**Pros:**

- Clean abstraction
- Easy to test with mocks
- Environment-specific configuration
- Consistent error handling

**Cons:**

- Advanced features need special handling
- Maintenance of multiple implementations

### Direct SDK Usage

```typescript
// Kafka directly
const kafka = new Kafka({ brokers: ['localhost:9092'] });
const producer = kafka.producer();
await producer.send({ topic: 'users', messages: [{ value: JSON.stringify(data) }] });
```

**Pros:**

- Full access to broker features
- No abstraction overhead
- Official SDK support

**Cons:**

- Tightly coupled to broker
- Inconsistent APIs across projects
- Harder to switch brokers
- Duplicate configuration

### Third-party Abstraction Libraries

Use libraries like `moleculer` or `nestjs-microservices`.

**Pros:**

- Battle-tested implementations
- Community support
- Rich feature set

**Cons:**

- Dependency on external library
- May not fit our exact needs
- Version compatibility issues
- Learning curve

### Custom Event Bus

Internal event system without external broker.

**Pros:**

- No external dependencies
- Simple implementation

**Cons:**

- No persistence
- Not distributed
- Not suitable for production at scale

## Implementation

### Interface Definition

```typescript
export interface MessageBroker {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  produce<T>(topic: string, message: T, options?: ProduceOptions): Promise<void>;
  produceBatch<T>(topic: string, messages: T[]): Promise<void>;

  subscribe<T>(
    topic: string,
    handler: MessageHandler<T>,
    options?: SubscribeOptions,
  ): Promise<Subscription>;

  createTopic(topic: string, options?: TopicOptions): Promise<void>;
}

export interface ProduceOptions {
  key?: string;
  headers?: Record<string, string>;
  partition?: number;
}

export interface SubscribeOptions {
  groupId?: string;
  fromBeginning?: boolean;
  autoCommit?: boolean;
}
```

### Broker Implementations

```
packages/shared/backend/src/messaging/
├── index.ts
├── broker.interface.ts
├── factory.ts
├── kafka/
│   ├── kafka.broker.ts
│   └── kafka.config.ts
└── rabbitmq/
    ├── rabbitmq.broker.ts
    └── rabbitmq.config.ts
```

### Metrics Integration

Each broker implementation emits:

- `queue_messages_produced_total`
- `queue_messages_consumed_total`
- `queue_messages_failed_total`
- `queue_processing_duration_seconds`
- `queue_consumer_lag`

### Error Handling

```typescript
// Retry with exponential backoff
const retryHandler = createRetryHandler({
  maxRetries: 3,
  backoff: 'exponential',
  initialDelay: 1000,
  maxDelay: 30000,
});

await broker.subscribe(
  'orders.created',
  retryHandler(async (message) => {
    await processOrder(message);
  }),
);
```

## Usage Example

```typescript
import { MessageBrokerFactory } from '@boilerplate/shared-backend';

// Create broker based on environment
const broker = MessageBrokerFactory.create(process.env.MESSAGE_BROKER as 'kafka' | 'rabbitmq', {
  kafka: {
    brokers: process.env.KAFKA_BROKERS?.split(',') || [],
    clientId: 'api-service',
  },
  rabbitmq: {
    url: process.env.RABBITMQ_URL,
    exchange: 'app.events',
  },
});

// Connect
await broker.connect();

// Produce
await broker.produce('users.created', {
  userId: user.id,
  email: user.email,
  timestamp: new Date().toISOString(),
});

// Subscribe
await broker.subscribe('users.created', async (message) => {
  await sendWelcomeEmail(message.email);
});
```

## Links

- Depends on: [ADR-0001](./0001-monorepo-structure.md) (shared package)
- Related: Queue metrics in observability package

---

## Notes

Consider adding a mock broker implementation for testing that stores messages in memory. This makes integration testing easier without requiring a running broker.

Future consideration: Add dead letter queue handling as a standard feature.
