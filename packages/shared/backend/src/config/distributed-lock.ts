import { RedisManager } from './redis.config';
import { createLogger } from '../logger';
import { randomUUID } from 'crypto';
import { hostname } from 'os';

const logger = createLogger('distributed-lock');

// ---------------------------------------------------------------------------
// Types (local config types — not shared via @boilerplate/types)
// ---------------------------------------------------------------------------

interface DistributedLockConfig {
  keyPrefix?: string;
  defaultTtlMs?: number;
  retryAttempts?: number;
  retryDelayMs?: number;
  retryBackoffMultiplier?: number;
  maxRetryDelayMs?: number;
}

interface LockResult {
  acquired: boolean;
  key: string;
  ownerId: string;
  expiresAt?: Date;
}

interface DistributedLockOptions {
  ttlMs?: number;
  ownerId?: string;
  retryAttempts?: number;
  retryDelayMs?: number;
}

// ---------------------------------------------------------------------------
// Lua Scripts (atomic operations)
// ---------------------------------------------------------------------------

const RELEASE_SCRIPT = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
else
  return 0
end
`;

const EXTEND_SCRIPT = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('pexpire', KEYS[1], ARGV[2])
else
  return 0
end
`;

// ---------------------------------------------------------------------------
// DistributedLock
// ---------------------------------------------------------------------------

/**
 * Redis-backed distributed lock for multi-instance deployments.
 *
 * Uses SET NX PX for atomic acquisition and Lua scripts for
 * safe release / extension (owner verification).
 *
 * @example
 * ```ts
 * const lock = new DistributedLock({ keyPrefix: 'myapp:lock' });
 *
 * // Manual acquire / release
 * const result = await lock.acquireLock('cron:daily-report');
 * if (result.acquired) {
 *   try { await runReport(); }
 *   finally { await lock.releaseLock('cron:daily-report', result.ownerId); }
 * }
 *
 * // Convenience wrapper
 * await lock.withLock('cron:daily-report', async () => {
 *   await runReport();
 * });
 * ```
 */
class DistributedLock {
  private readonly keyPrefix: string;
  private readonly defaultTtlMs: number;
  private readonly retryAttempts: number;
  private readonly retryDelayMs: number;
  private readonly retryBackoffMultiplier: number;
  private readonly maxRetryDelayMs: number;

  constructor(config?: DistributedLockConfig) {
    this.keyPrefix = config?.keyPrefix ?? 'lock';
    this.defaultTtlMs = config?.defaultTtlMs ?? 30_000;
    this.retryAttempts = config?.retryAttempts ?? 3;
    this.retryDelayMs = config?.retryDelayMs ?? 200;
    this.retryBackoffMultiplier = config?.retryBackoffMultiplier ?? 2;
    this.maxRetryDelayMs = config?.maxRetryDelayMs ?? 5_000;
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Attempt to acquire a distributed lock.
   *
   * Uses Redis `SET key ownerId NX PX ttl` for atomic, non-blocking acquisition.
   * Retries with exponential back-off when the lock is already held.
   */
  async acquireLock(lockKey: string, options?: DistributedLockOptions): Promise<LockResult> {
    const fullKey = `${this.keyPrefix}:${lockKey}`;
    const ownerId = options?.ownerId ?? this.generateOwnerId();
    const ttlMs = options?.ttlMs ?? this.defaultTtlMs;
    const maxAttempts = options?.retryAttempts ?? this.retryAttempts;
    const baseDelay = options?.retryDelayMs ?? this.retryDelayMs;

    const client = RedisManager.getInstance();

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const result = await client.set(fullKey, ownerId, {
          NX: true,
          PX: ttlMs,
        });

        if (result !== null) {
          const expiresAt = new Date(Date.now() + ttlMs);
          logger.debug('Lock acquired', { key: fullKey, ownerId, expiresAt });
          return { acquired: true, key: fullKey, ownerId, expiresAt };
        }
      } catch (error) {
        logger.warn('Lock acquisition attempt failed', {
          key: fullKey,
          attempt: attempt + 1,
          error: error instanceof Error ? error.message : String(error),
        });
      }

      // If there are remaining attempts, wait before retrying
      if (attempt < maxAttempts - 1) {
        const jitter = Math.random() * baseDelay * 0.5;
        const delay = Math.min(
          baseDelay * Math.pow(this.retryBackoffMultiplier, attempt) + jitter,
          this.maxRetryDelayMs,
        );
        logger.debug('Lock not acquired, retrying', {
          key: fullKey,
          attempt: attempt + 1,
          nextRetryMs: delay,
        });
        await this.sleep(delay);
      }
    }

    logger.debug('Lock acquisition failed after retries', {
      key: fullKey,
      attempts: maxAttempts,
    });

    return { acquired: false, key: fullKey, ownerId };
  }

  /**
   * Release a lock only if the caller is the current owner.
   *
   * Uses a Lua script for atomic check-and-delete so that a lock
   * cannot be released by a different owner or after expiry + re-acquisition.
   */
  async releaseLock(lockKey: string, ownerId: string): Promise<boolean> {
    const fullKey = `${this.keyPrefix}:${lockKey}`;
    const client = RedisManager.getInstance();

    const result = await client.eval(RELEASE_SCRIPT, {
      keys: [fullKey],
      arguments: [ownerId],
    });

    const released = result === 1;

    if (released) {
      logger.debug('Lock released', { key: fullKey, ownerId });
    } else {
      logger.warn('Lock release failed — owner mismatch or lock expired', {
        key: fullKey,
        ownerId,
      });
    }

    return released;
  }

  /**
   * Extend the TTL of a lock only if the caller is the current owner.
   *
   * Uses a Lua script for atomic check-and-pexpire.
   */
  async extendLock(lockKey: string, ownerId: string, ttlMs?: number): Promise<boolean> {
    const fullKey = `${this.keyPrefix}:${lockKey}`;
    const effectiveTtl = ttlMs ?? this.defaultTtlMs;
    const client = RedisManager.getInstance();

    const result = await client.eval(EXTEND_SCRIPT, {
      keys: [fullKey],
      arguments: [ownerId, String(effectiveTtl)],
    });

    const extended = result === 1;

    if (extended) {
      logger.debug('Lock extended', { key: fullKey, ownerId, ttlMs: effectiveTtl });
    } else {
      logger.warn('Lock extension failed — owner mismatch or lock expired', {
        key: fullKey,
        ownerId,
      });
    }

    return extended;
  }

  /**
   * Execute a function while holding a distributed lock.
   *
   * Acquires the lock, runs the function, and guarantees release in a
   * `finally` block — even if the function throws.
   *
   * @throws Error when the lock cannot be acquired after all retry attempts.
   */
  async withLock<T>(
    lockKey: string,
    fn: () => Promise<T>,
    options?: DistributedLockOptions,
  ): Promise<T> {
    const result = await this.acquireLock(lockKey, options);

    if (!result.acquired) {
      throw new Error(`Failed to acquire lock: ${lockKey}`);
    }

    try {
      return await fn();
    } finally {
      try {
        await this.releaseLock(lockKey, result.ownerId);
      } catch (releaseError) {
        logger.error('Failed to release lock (will expire via TTL)', {
          key: lockKey,
          ownerId: result.ownerId,
          error: releaseError instanceof Error ? releaseError.message : String(releaseError),
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private generateOwnerId(): string {
    return `${hostname()}:${process.pid}:${randomUUID()}`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export { DistributedLock };
export type { DistributedLockConfig, LockResult, DistributedLockOptions };
