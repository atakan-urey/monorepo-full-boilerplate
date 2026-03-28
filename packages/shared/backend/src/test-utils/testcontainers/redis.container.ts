/**
 * Redis Testcontainer Setup
 *
 * Provides Redis container for integration tests
 */

import { RedisContainer, StartedRedisContainer } from '@testcontainers/redis';
import Redis from 'ioredis';

export interface RedisTestConfig {
  image?: string;
  password?: string;
}

export class RedisTestContainer {
  private container: StartedRedisContainer | null = null;
  private client: Redis | null = null;
  private config: Required<RedisTestConfig>;

  constructor(config: RedisTestConfig = {}) {
    this.config = {
      image: config.image || 'redis:7-alpine',
      password: config.password || '',
    };
  }

  async start(): Promise<void> {
    console.log('🔴 Starting Redis container...');

    this.container = await new RedisContainer(this.config.image).withReuse().start();

    console.log('✅ Redis container started');
  }

  async stop(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }

    if (this.container) {
      console.log('🛑 Stopping Redis container...');
      await this.container.stop();
      this.container = null;
      console.log('✅ Redis container stopped');
    }
  }

  getConnectionString(): string {
    if (!this.container) {
      throw new Error('Redis container not started. Call start() first.');
    }
    return this.container.getConnectionUrl();
  }

  getClient(): Redis {
    if (!this.container) {
      throw new Error('Redis container not started. Call start() first.');
    }

    if (!this.client) {
      const options: Record<string, unknown> = {
        host: this.container.getHost(),
        port: this.container.getPort(),
        lazyConnect: true,
      };
      if (this.config.password) {
        options['password'] = this.config.password;
      }
      this.client = new Redis(options as any);
    }

    return this.client;
  }

  async flushAll(): Promise<void> {
    const client = this.getClient();
    await client.flushall();
  }
}

// Singleton instances
let redisContainer: RedisTestContainer | null = null;

export const setupRedis = async (config?: RedisTestConfig): Promise<RedisTestContainer> => {
  if (!redisContainer) {
    redisContainer = new RedisTestContainer(config);
    await redisContainer.start();
  }
  return redisContainer;
};

export const teardownRedis = async (): Promise<void> => {
  if (redisContainer) {
    await redisContainer.stop();
    redisContainer = null;
  }
};

export const getRedisContainer = (): RedisTestContainer | null => {
  return redisContainer;
};
