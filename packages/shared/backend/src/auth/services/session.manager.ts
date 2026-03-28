/**
 * Session Manager (Singleton)
 *
 * Centralized session management with Redis caching and database persistence.
 * Follows the RedisManager singleton pattern for consistent initialization.
 */

import { v4 as uuidv4 } from 'uuid';
import { RedisManager } from '../../config/redis.config';
import { createLogger } from '../../logger';
import { compareFingerprints } from '../utils/device-fingerprint';
import type {
  ISessionManager,
  ISessionPersistence,
  SessionManagerConfig,
  CreateSessionInput,
  SessionData,
  ListSessionsOptions,
  RevokeSessionInput,
  RevokeReason,
  DeviceFingerprint,
} from '../types/auth.types';

const logger = createLogger('session-manager');

/**
 * Default configuration
 */
const DEFAULT_CONFIG: SessionManagerConfig = {
  maxConcurrentSessions: 5,
  sessionTtl: 7 * 24 * 60 * 60, // 7 days in seconds
  keyPrefix: 'session:',
  validateDevice: true,
  alertOnNewDevice: false,
};

/**
 * Session Manager
 *
 * Handles session lifecycle with:
 * - Redis caching for fast lookups
 * - Database persistence for durability
 * - Device fingerprint validation
 * - Concurrent session limiting
 */
export class SessionManager implements ISessionManager {
  private static instance: SessionManager | null = null;
  private persistence: ISessionPersistence | null = null;
  private config: SessionManagerConfig;
  private useRedis: boolean = false;

  private constructor(config: Partial<SessionManagerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initialize SessionManager with persistence adapter
   *
   * @param persistence Database persistence adapter (TypeORM or Mongoose)
   * @param config Optional configuration overrides
   */
  static initialize(
    persistence: ISessionPersistence,
    config?: Partial<SessionManagerConfig>,
  ): SessionManager {
    if (this.instance) {
      logger.warn('SessionManager already initialized');
      return this.instance;
    }

    this.instance = new SessionManager(config);
    this.instance.persistence = persistence;
    this.instance.useRedis = RedisManager.isConnected();

    logger.info('SessionManager initialized', {
      maxConcurrentSessions: this.instance.config.maxConcurrentSessions,
      sessionTtl: this.instance.config.sessionTtl,
      useRedis: this.instance.useRedis,
    });

    return this.instance;
  }

  /**
   * Get the SessionManager instance
   */
  static getInstance(): SessionManager {
    if (!this.instance) {
      throw new Error('SessionManager not initialized. Call SessionManager.initialize() first.');
    }
    return this.instance;
  }

  /**
   * Check if SessionManager is initialized
   */
  static isInitialized(): boolean {
    return this.instance !== null;
  }

  /**
   * Reset instance (for testing)
   */
  static reset(): void {
    this.instance = null;
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private get persistence_(): ISessionPersistence {
    if (!this.persistence) {
      throw new Error('Persistence adapter not configured');
    }
    return this.persistence;
  }

  private cacheKey(sessionId: string): string {
    return `${this.config.keyPrefix}${sessionId}`;
  }

  /**
   * Cache session in Redis
   */
  private async cacheSession(session: SessionData): Promise<void> {
    if (!this.useRedis) return;

    try {
      const ttl = Math.max(0, Math.floor((session.expiresAt.getTime() - Date.now()) / 1000));

      if (ttl > 0) {
        await RedisManager.setJSON(this.cacheKey(session.id), session, ttl);
      }
    } catch (error) {
      logger.warn('Failed to cache session', { sessionId: session.id, error });
    }
  }

  /**
   * Get session from cache
   */
  private async getCachedSession(sessionId: string): Promise<SessionData | null> {
    if (!this.useRedis) return null;

    try {
      return await RedisManager.getJSON<SessionData>(this.cacheKey(sessionId));
    } catch (error) {
      logger.warn('Failed to get cached session', { sessionId, error });
      return null;
    }
  }

  /**
   * Invalidate session cache
   */
  private async invalidateCache(sessionId: string): Promise<void> {
    if (!this.useRedis) return;

    try {
      await RedisManager.del(this.cacheKey(sessionId));
    } catch (error) {
      logger.warn('Failed to invalidate session cache', { sessionId, error });
    }
  }

  /**
   * Enforce concurrent session limit
   */
  private async enforceSessionLimit(userId: string, currentSessionId?: string): Promise<void> {
    if (this.config.maxConcurrentSessions <= 0) return;

    const activeSessions = await this.persistence_.findByUserId(userId, {
      activeOnly: true,
    });

    // Exclude current session from count
    const otherSessions = currentSessionId
      ? activeSessions.filter((s) => s.id !== currentSessionId)
      : activeSessions;

    if (otherSessions.length >= this.config.maxConcurrentSessions) {
      // Revoke oldest sessions to make room
      const sessionsToRevoke = otherSessions
        .sort((a, b) => a.lastActivityAt.getTime() - b.lastActivityAt.getTime())
        .slice(0, otherSessions.length - this.config.maxConcurrentSessions + 1);

      for (const session of sessionsToRevoke) {
        await this.revoke({
          sessionId: session.id,
          reason: 'concurrent_limit',
        });
      }

      logger.info('Revoked sessions due to concurrent limit', {
        userId,
        revokedCount: sessionsToRevoke.length,
      });
    }
  }

  // ============================================================================
  // Core CRUD Operations
  // ============================================================================

  /**
   * Create a new session
   */
  async create(input: CreateSessionInput): Promise<SessionData> {
    const sessionId = uuidv4();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + (input.expiresIn || this.config.sessionTtl) * 1000);

    // Check for existing session on same device
    const existingSession = await this.persistence_.findByUserId(input.userId, {
      activeOnly: true,
    });

    const sameDeviceSession = existingSession.find((s) => s.device.hash === input.device.hash);

    if (sameDeviceSession) {
      // Update existing session instead of creating new one
      const updateData: Partial<SessionData> = { lastActivityAt: now };
      if (input.abilities) updateData.abilities = input.abilities;
      if (input.metadata) updateData.metadata = input.metadata;
      if (input.refreshTokenId) updateData.refreshTokenId = input.refreshTokenId;

      const updated = await this.update(sameDeviceSession.id, updateData);

      if (updated) {
        logger.debug('Reused existing session for same device', {
          sessionId: sameDeviceSession.id,
          userId: input.userId,
        });
        return updated;
      }
    }

    // Enforce concurrent session limit
    await this.enforceSessionLimit(input.userId);

    const sessionData: SessionData = {
      id: sessionId,
      userId: input.userId,
      userType: input.userType,
      device: input.device,
      ip: input.ip,
      isActive: true,
      lastActivityAt: now,
      expiresAt,
      createdAt: now,
    };

    // Only add optional properties if they have values
    if (input.abilities) sessionData.abilities = input.abilities;
    if (input.metadata) sessionData.metadata = input.metadata;
    if (input.refreshTokenId) sessionData.refreshTokenId = input.refreshTokenId;

    // Persist to database
    const session = await this.persistence_.create(sessionData);

    // Cache in Redis
    await this.cacheSession(session);

    logger.info('Session created', {
      sessionId: session.id,
      userId: session.userId,
      userType: session.userType,
      expiresAt: session.expiresAt,
    });

    return session;
  }

  /**
   * Get session by ID
   */
  async get(sessionId: string): Promise<SessionData | null> {
    // Try cache first
    const cached = await this.getCachedSession(sessionId);
    if (cached) {
      return cached;
    }

    // Fallback to database
    const session = await this.persistence_.findById(sessionId);

    if (session && session.isActive) {
      // Refresh cache
      await this.cacheSession(session);
    }

    return session;
  }

  /**
   * Get sessions by user ID
   */
  async getByUserId(userId: string, options?: ListSessionsOptions): Promise<SessionData[]> {
    return this.persistence_.findByUserId(userId, options);
  }

  /**
   * Update session
   */
  async update(sessionId: string, data: Partial<SessionData>): Promise<SessionData | null> {
    const session = await this.persistence_.update(sessionId, data);

    if (session) {
      // Update cache
      await this.cacheSession(session);
    }

    return session;
  }

  // ============================================================================
  // Activity Tracking
  // ============================================================================

  /**
   * Update session last activity timestamp
   */
  async touch(sessionId: string): Promise<void> {
    const session = await this.get(sessionId);
    if (!session || !session.isActive) return;

    await this.update(sessionId, {
      lastActivityAt: new Date(),
    });
  }

  // ============================================================================
  // Revocation
  // ============================================================================

  /**
   * Revoke a session
   */
  async revoke(input: RevokeSessionInput): Promise<boolean> {
    const session = await this.get(input.sessionId);
    if (!session) {
      return false;
    }

    const revokeData: Partial<SessionData> = {
      isActive: false,
      revokedAt: new Date(),
      revokedReason: input.reason || 'logout',
    };
    if (input.revokedBy) revokeData.revokedBy = input.revokedBy;

    const updated = await this.update(input.sessionId, revokeData);

    if (updated) {
      // Invalidate cache
      await this.invalidateCache(input.sessionId);

      logger.info('Session revoked', {
        sessionId: input.sessionId,
        reason: input.reason,
        revokedBy: input.revokedBy,
      });

      return true;
    }

    return false;
  }

  /**
   * Revoke all sessions for a user
   */
  async revokeAllForUser(
    userId: string,
    reason?: RevokeReason,
    exceptSessionId?: string,
  ): Promise<number> {
    // Get all active sessions first (for cache invalidation)
    const sessions = await this.getByUserId(userId, { activeOnly: true });

    // Revoke in database
    const count = await this.persistence_.countActive(userId);

    // Use persistence method if available, otherwise iterate
    if ('revokeAllForUser' in this.persistence_) {
      await (this.persistence_ as any).revokeAllForUser(
        userId,
        reason || 'logout',
        undefined,
        exceptSessionId,
      );
    } else {
      for (const session of sessions) {
        if (session.id !== exceptSessionId) {
          await this.revoke({
            sessionId: session.id,
            reason: reason || 'logout',
          });
        }
      }
    }

    // Invalidate cache for all sessions
    for (const session of sessions) {
      if (session.id !== exceptSessionId) {
        await this.invalidateCache(session.id);
      }
    }

    logger.info('Revoked all sessions for user', {
      userId,
      reason,
      count: exceptSessionId ? count - 1 : count,
    });

    return exceptSessionId ? count - 1 : count;
  }

  /**
   * Revoke sessions by device hash
   */
  async revokeByDevice(userId: string, deviceHash: string): Promise<boolean> {
    if ('revokeByDevice' in this.persistence_) {
      const result = await (this.persistence_ as any).revokeByDevice(userId, deviceHash, 'logout');

      // Invalidate cache for affected sessions
      const sessions = await this.getByUserId(userId);
      for (const session of sessions) {
        if (session.device.hash === deviceHash) {
          await this.invalidateCache(session.id);
        }
      }

      return result;
    }

    // Fallback: find and revoke manually
    const sessions = await this.getByUserId(userId, { activeOnly: true });
    const session = sessions.find((s) => s.device.hash === deviceHash);

    if (session) {
      return this.revoke({ sessionId: session.id, reason: 'logout' });
    }

    return false;
  }

  // ============================================================================
  // Validation
  // ============================================================================

  /**
   * Validate session (check if active and not expired)
   */
  async validate(sessionId: string): Promise<SessionData | null> {
    const session = await this.get(sessionId);

    if (!session) {
      return null;
    }

    // Check if active
    if (!session.isActive) {
      return null;
    }

    // Check expiration
    if (new Date() >= session.expiresAt) {
      // Auto-revoke expired session
      await this.revoke({
        sessionId,
        reason: 'expired',
      });
      return null;
    }

    return session;
  }

  /**
   * Validate device fingerprint matches session
   */
  async isValidDevice(sessionId: string, currentDevice: DeviceFingerprint): Promise<boolean> {
    if (!this.config.validateDevice) {
      return true;
    }

    const session = await this.get(sessionId);
    if (!session) {
      return false;
    }

    const comparison = compareFingerprints(session.device, currentDevice, false);

    if (!comparison.match && this.config.alertOnNewDevice) {
      logger.warn('Device mismatch detected', {
        sessionId,
        userId: session.userId,
        changes: comparison.changes,
      });
    }

    return comparison.match;
  }

  // ============================================================================
  // Cleanup
  // ============================================================================

  /**
   * Clean up expired sessions
   */
  async cleanupExpired(): Promise<number> {
    const count = await this.persistence_.deleteExpired();

    if (count > 0) {
      logger.info('Cleaned up expired sessions', { count });
    }

    return count;
  }

  // ============================================================================
  // Metrics
  // ============================================================================

  /**
   * Get count of active sessions
   */
  async getActiveCount(userId?: string): Promise<number> {
    return this.persistence_.countActive(userId);
  }

  /**
   * Get session statistics for a user
   */
  async getUserSessionStats(userId: string): Promise<{
    total: number;
    active: number;
    devices: string[];
  }> {
    const sessions = await this.getByUserId(userId);
    const activeSessions = sessions.filter((s) => s.isActive);
    const devices = [...new Set(activeSessions.map((s) => s.device.hash))];

    return {
      total: sessions.length,
      active: activeSessions.length,
      devices,
    };
  }
}

/**
 * Export factory function for convenience
 */
export function createSessionManager(
  persistence: ISessionPersistence,
  config?: Partial<SessionManagerConfig>,
): SessionManager {
  return SessionManager.initialize(persistence, config);
}
