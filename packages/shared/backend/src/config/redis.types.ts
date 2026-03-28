/**
 * Injectable Redis service interface.
 * Mirrors RedisManager's utility methods for DI-friendly access.
 *
 * Excludes lifecycle methods (connect/disconnect) which remain on RedisManager.
 */
export interface IRedisService {
  isConnected(): boolean;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, expiresIn?: number): Promise<void>;
  del(key: string): Promise<number>;
  exists(key: string): Promise<boolean>;
  setJSON<T>(key: string, value: T, expiresIn?: number): Promise<void>;
  getJSON<T>(key: string): Promise<T | null>;
  incr(key: string): Promise<number>;
  ttl(key: string): Promise<number>;
  delByPattern(pattern: string): Promise<number>;
}
