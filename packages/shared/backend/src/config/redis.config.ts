import { createClient, RedisClientType } from 'redis';
import { createLogger } from '../logger';
import { getEnv } from './env.config';

const logger = createLogger('redis');

/**
 * Redis Connection Options
 */
export interface RedisOptions {
  host: string;
  port: number;
  password?: string;
  db?: number;
  keyPrefix?: string;
  maxRetries?: number;
  retryDelay?: number;
  connectTimeout?: number;
  keepAlive?: number;
}

/**
 * Redis Manager - Singleton connection manager
 */
export class RedisManager {
  private static instance: RedisClientType | null = null;
  private static subscriber: RedisClientType | null = null;

  /**
   * Build Redis URL from options
   */
  private static buildUrl(options: RedisOptions): string {
    const { host, port, password, db } = options;
    let url = `redis://`;
    if (password) url += `:${password}@`;
    url += `${host}:${port}`;
    if (db !== undefined) url += `/${db}`;
    return url;
  }

  /**
   * Initialize Redis connection
   */
  static async connect(options: RedisOptions): Promise<RedisClientType> {
    if (this.instance) {
      logger.warn('Redis connection already established');
      return this.instance;
    }

    try {
      const url = this.buildUrl(options);
      logger.info(`Connecting to Redis: ${options.host}:${options.port}`);

      this.instance = createClient({
        url,
        socket: {
          reconnectStrategy: (retries: number) => {
            const maxRetries = options.maxRetries || 10;
            const maxDelay = 5000;
            const minDelay = options.retryDelay || 1000;

            if (retries > maxRetries) {
              logger.error('Max Redis reconnection attempts exceeded');
              return new Error('Max retries exceeded');
            }

            const delay = Math.min(Math.max(Math.pow(2, retries) * 100, minDelay), maxDelay);
            logger.info(`Redis reconnecting in ${delay}ms (attempt ${retries}/${maxRetries})`);
            return delay;
          },
          connectTimeout: options.connectTimeout || 10000,
          keepAlive: options.keepAlive || 5000,
        },
      }) as RedisClientType;

      // Event handlers
      this.instance.on('error', (error: Error) => {
        logger.error('Redis connection error', { error: error.message });
      });

      this.instance.on('connect', () => {
        logger.info('Redis connection established');
      });

      this.instance.on('reconnecting', () => {
        logger.info('Redis connection reconnecting...');
      });

      this.instance.on('end', () => {
        logger.info('Redis connection ended');
      });

      await this.instance.connect();
      return this.instance;
    } catch (error: any) {
      logger.error('Failed to connect to Redis', { error: error.message });
      throw error;
    }
  }

  /**
   * Get the Redis client instance
   */
  static getInstance(): RedisClientType {
    if (!this.instance) {
      throw new Error('Redis not initialized. Call RedisManager.connect() first.');
    }
    return this.instance;
  }

  /**
   * Get or create a subscriber client (for pub/sub)
   */
  static async getSubscriber(): Promise<RedisClientType> {
    if (!this.instance) {
      throw new Error('Redis not initialized. Call RedisManager.connect() first.');
    }

    if (!this.subscriber) {
      this.subscriber = this.instance.duplicate() as RedisClientType;
      await this.subscriber.connect();
    }

    return this.subscriber;
  }

  /**
   * Close the Redis connection
   */
  static async disconnect(): Promise<void> {
    if (this.subscriber) {
      await this.subscriber.disconnect();
      this.subscriber = null;
    }

    if (this.instance) {
      await this.instance.disconnect();
      this.instance = null;
      logger.info('Redis connection closed successfully');
    }
  }

  /**
   * Check if connected
   */
  static isConnected(): boolean {
    return this.instance?.isOpen ?? false;
  }

  /**
   * Ping Redis server
   */
  static async ping(): Promise<string> {
    if (!this.instance) {
      throw new Error('Redis not initialized');
    }
    return this.instance.ping();
  }

  // ============ Utility Methods ============

  /**
   * Set value with optional expiration (seconds)
   */
  static async set(key: string, value: string, expiresIn?: number): Promise<void> {
    const client = this.getInstance();
    if (expiresIn) {
      await client.setEx(key, expiresIn, value);
    } else {
      await client.set(key, value);
    }
  }

  /**
   * Get value
   */
  static async get(key: string): Promise<string | null> {
    const client = this.getInstance();
    return client.get(key);
  }

  /**
   * Delete key
   */
  static async del(key: string): Promise<number> {
    const client = this.getInstance();
    return client.del(key);
  }

  /**
   * Check if key exists
   */
  static async exists(key: string): Promise<boolean> {
    const client = this.getInstance();
    const count = await client.exists(key);
    return count > 0;
  }

  /**
   * Set object as JSON
   */
  static async setJSON<T>(key: string, value: T, expiresIn?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), expiresIn);
  }

  /**
   * Get object from JSON
   */
  static async getJSON<T>(key: string): Promise<T | null> {
    const value = await this.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }

  /**
   * Increment value
   */
  static async incr(key: string): Promise<number> {
    const client = this.getInstance();
    return client.incr(key);
  }

  /**
   * Get TTL (time to live) in seconds
   */
  static async ttl(key: string): Promise<number> {
    const client = this.getInstance();
    return client.ttl(key);
  }

  /**
   * Delete keys by pattern
   */
  static async delByPattern(pattern: string): Promise<number> {
    const client = this.getInstance();
    let cursor = 0;
    let deletedCount = 0;

    do {
      const result = await client.scan(cursor, { MATCH: pattern, COUNT: 100 });
      cursor = result.cursor;

      if (result.keys.length > 0) {
        deletedCount += await client.del(result.keys);
      }
    } while (cursor !== 0);

    return deletedCount;
  }
}

/**
 * Create Redis client from environment variables (validated via Zod)
 */
export const createRedisClient = async (): Promise<RedisClientType> => {
  const env = getEnv();

  const options: RedisOptions = {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
  };

  if (env.REDIS_PASSWORD) {
    options.password = env.REDIS_PASSWORD;
  }

  if (env.REDIS_DB !== undefined) {
    options.db = env.REDIS_DB;
  }

  return RedisManager.connect(options);
};
