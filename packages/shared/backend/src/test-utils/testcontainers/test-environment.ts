/**
 * Test Environment Manager
 *
 * Manages multiple containers for integration tests
 */

import { PostgresTestContainer, setupPostgres, teardownPostgres } from './postgres.container';
import { RedisTestContainer, setupRedis, teardownRedis } from './redis.container';
import { MongoTestContainer, setupMongo, teardownMongo } from './mongo.container';
import { KafkaTestContainer, setupKafka, teardownKafka } from './kafka.container';

export interface TestEnvironmentConfig {
  postgres?: boolean;
  redis?: boolean;
  mongo?: boolean;
  kafka?: boolean;
}

export interface TestEnvironmentContainers {
  postgres?: PostgresTestContainer;
  redis?: RedisTestContainer;
  mongo?: MongoTestContainer;
  kafka?: KafkaTestContainer;
}

export class TestEnvironment {
  private containers: TestEnvironmentContainers = {};
  private config: TestEnvironmentConfig;

  constructor(config: TestEnvironmentConfig) {
    this.config = config;
  }

  async start(): Promise<TestEnvironmentContainers> {
    console.log('🚀 Starting test environment...');

    const promises: Promise<void>[] = [];

    if (this.config.postgres) {
      promises.push(
        setupPostgres().then((c) => {
          this.containers.postgres = c;
        }),
      );
    }

    if (this.config.redis) {
      promises.push(
        setupRedis().then((c) => {
          this.containers.redis = c;
        }),
      );
    }

    if (this.config.mongo) {
      promises.push(
        setupMongo().then((c) => {
          this.containers.mongo = c;
        }),
      );
    }

    if (this.config.kafka) {
      promises.push(
        setupKafka().then((c) => {
          this.containers.kafka = c;
        }),
      );
    }

    await Promise.all(promises);

    console.log('✅ Test environment ready');
    return this.containers;
  }

  async stop(): Promise<void> {
    console.log('🛑 Stopping test environment...');

    const promises: Promise<void>[] = [];

    if (this.config.postgres) {
      promises.push(teardownPostgres());
    }

    if (this.config.redis) {
      promises.push(teardownRedis());
    }

    if (this.config.mongo) {
      promises.push(teardownMongo());
    }

    if (this.config.kafka) {
      promises.push(teardownKafka());
    }

    await Promise.all(promises);

    console.log('✅ Test environment stopped');
  }

  async clean(): Promise<void> {
    if (this.containers.postgres) {
      await this.containers.postgres.clearDatabase();
    }

    if (this.containers.redis) {
      await this.containers.redis.flushAll();
    }

    if (this.containers.mongo) {
      await this.containers.mongo.clearDatabase();
    }

  }

  getContainers(): TestEnvironmentContainers {
    return this.containers;
  }
}

// Global test environment instance
let testEnvironment: TestEnvironment | null = null;

export const setupTestEnvironment = async (
  config: TestEnvironmentConfig,
): Promise<TestEnvironmentContainers> => {
  if (!testEnvironment) {
    testEnvironment = new TestEnvironment(config);
    return testEnvironment.start();
  }
  return testEnvironment.getContainers();
};

export const teardownTestEnvironment = async (): Promise<void> => {
  if (testEnvironment) {
    await testEnvironment.stop();
    testEnvironment = null;
  }
};

export const getTestEnvironment = (): TestEnvironment | null => {
  return testEnvironment;
};

export const cleanTestEnvironment = async (): Promise<void> => {
  if (testEnvironment) {
    await testEnvironment.clean();
  }
};
