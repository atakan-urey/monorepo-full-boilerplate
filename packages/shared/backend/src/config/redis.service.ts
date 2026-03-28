import { Injectable } from '@nestjs/common';
import type { IRedisService } from './redis.types';
import { RedisManager } from './redis.config';

/**
 * Injection token for the Redis service.
 * Use with @Inject(REDIS_SERVICE_TOKEN) in NestJS providers.
 */
export const REDIS_SERVICE_TOKEN = 'REDIS_SERVICE';

/**
 * Injectable Redis service that delegates to RedisManager statics.
 *
 * Provides a DI-friendly wrapper so consumers can inject and mock
 * Redis access without depending on static method calls directly.
 */
@Injectable()
export class RedisService implements IRedisService {
  isConnected(): boolean {
    return RedisManager.isConnected();
  }

  async get(key: string): Promise<string | null> {
    return RedisManager.get(key);
  }

  async set(key: string, value: string, expiresIn?: number): Promise<void> {
    return RedisManager.set(key, value, expiresIn);
  }

  async del(key: string): Promise<number> {
    return RedisManager.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return RedisManager.exists(key);
  }

  async setJSON<T>(key: string, value: T, expiresIn?: number): Promise<void> {
    return RedisManager.setJSON(key, value, expiresIn);
  }

  async getJSON<T>(key: string): Promise<T | null> {
    return RedisManager.getJSON<T>(key);
  }

  async incr(key: string): Promise<number> {
    return RedisManager.incr(key);
  }

  async ttl(key: string): Promise<number> {
    return RedisManager.ttl(key);
  }

  async delByPattern(pattern: string): Promise<number> {
    return RedisManager.delByPattern(pattern);
  }
}
