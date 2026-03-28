# Testcontainers Integration

This module provides Docker containers for integration testing using [Testcontainers](https://testcontainers.com/).

## Available Containers

| Container  | Class                   | Description                     |
| ---------- | ----------------------- | ------------------------------- |
| PostgreSQL | `PostgresTestContainer` | PostgreSQL 15 for TypeORM tests |
| Redis      | `RedisTestContainer`    | Redis 7 for cache/session tests |
| MongoDB    | `MongoTestContainer`    | MongoDB 6 for Mongoose tests    |
| Kafka      | `KafkaTestContainer`    | Kafka 7.4 for messaging tests   |

## Usage

### Single Container

```typescript
import { setupPostgres, teardownPostgres } from '@boilerplate/shared-backend/test-utils';

beforeAll(async () => {
  const container = await setupPostgres();
  const dataSource = await container.getDataSource([UserEntity]);
});

afterAll(async () => {
  await teardownPostgres();
});
```

### Multiple Containers (Test Environment)

```typescript
import {
  setupTestEnvironment,
  teardownTestEnvironment,
  cleanTestEnvironment,
} from '@boilerplate/shared-backend/test-utils';

beforeAll(async () => {
  const containers = await setupTestEnvironment({
    postgres: true,
    redis: true,
    kafka: true,
  });
});

afterEach(async () => {
  await cleanTestEnvironment(); // Clear data between tests
});

afterAll(async () => {
  await teardownTestEnvironment();
});
```

## Jest Configuration

### Global Setup

```javascript
// jest.global-setup.ts
import { setupTestEnvironment } from '@boilerplate/shared-backend/test-utils';

export default async () => {
  await setupTestEnvironment({
    postgres: true,
    redis: true,
  });
};
```

### Global Teardown

```javascript
// jest.global-teardown.ts
import { teardownTestEnvironment } from '@boilerplate/shared-backend/test-utils';

export default async () => {
  await teardownTestEnvironment();
};
```

## Requirements

- Docker must be running
- Install testcontainers: `pnpm add -D @testcontainers/postgresql @testcontainers/redis @testcontainers/mongodb @testcontainers/kafka`
