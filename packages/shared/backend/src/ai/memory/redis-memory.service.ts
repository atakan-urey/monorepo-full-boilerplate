/**
 * Redis Memory Service
 *
 * Stores AI conversation history in Redis.
 * Best for production environments with distributed systems.
 *
 * Features:
 * - Session persistence with TTL
 * - Message history management
 * - Token limit enforcement
 * - User-based session listing
 */

import type { RedisClientType } from 'redis';
import type { AIChatMessage, MemoryType } from '@boilerplate/types/ai';
import { RedisManager } from '../../config/redis.config';
import type {
  IAIMemory,
  AISession,
  RedisMemoryConfig,
  SessionListOptions,
  SessionListResult,
} from './memory.interface';
import { generateSessionId, trimMessagesToTokenLimit } from './memory.interface';

// Redis key patterns
const KEYS = {
  session: (prefix: string, id: string) => `${prefix}:session:${id}`,
  messages: (prefix: string, id: string) => `${prefix}:messages:${id}`,
  userSessions: (prefix: string, userId: string) => `${prefix}:user:${userId}:sessions`,
  allSessions: (prefix: string) => `${prefix}:sessions`,
};

export class RedisMemoryService implements IAIMemory {
  readonly type: MemoryType = 'buffer';

  private readonly keyPrefix: string;
  private readonly sessionTTL: number;
  private readonly maxMessages: number;
  private readonly maxTokens: number;

  constructor(config: RedisMemoryConfig) {
    this.keyPrefix = config.keyPrefix ?? 'ai:memory';
    this.sessionTTL = config.sessionTTL ?? 86400; // 24 hours default
    this.maxMessages = config.maxMessages ?? 100;
    this.maxTokens = config.maxTokens ?? 8000;
  }

  private get redis(): RedisClientType {
    return RedisManager.getInstance();
  }

  async createSession(options?: {
    id?: string;
    userId?: string;
    title?: string;
    metadata?: Record<string, unknown>;
    ttl?: number;
  }): Promise<AISession> {
    const now = new Date();
    const ttl = options?.ttl ?? this.sessionTTL;

    // Build session object conditionally to satisfy exactOptionalPropertyTypes
    const session: AISession = {
      id: options?.id ?? generateSessionId(),
      messages: [],
      createdAt: now,
      updatedAt: now,
      expiresAt: new Date(now.getTime() + ttl * 1000),
    };

    // Add optional properties only if defined
    if (options?.userId) {
      session.userId = options.userId;
    }
    if (options?.title) {
      session.title = options.title;
    }
    if (options?.metadata) {
      session.metadata = options.metadata;
    }

    const sessionKey = KEYS.session(this.keyPrefix, session.id);

    // Store session data
    await this.redis.setEx(sessionKey, ttl, JSON.stringify(session));

    // Add to user's session list if userId provided
    if (session.userId) {
      const userKey = KEYS.userSessions(this.keyPrefix, session.userId);
      await this.redis.zAdd(userKey, {
        score: now.getTime(),
        value: session.id,
      });
    }

    // Add to global sessions list
    const allKey = KEYS.allSessions(this.keyPrefix);
    await this.redis.zAdd(allKey, {
      score: now.getTime(),
      value: session.id,
    });

    return session;
  }

  async getSession(sessionId: string): Promise<AISession | null> {
    const sessionKey = KEYS.session(this.keyPrefix, sessionId);
    const data = await this.redis.get(sessionKey);

    if (!data) return null;

    try {
      const session = JSON.parse(data) as AISession;
      // Convert date strings back to Date objects
      session.createdAt = new Date(session.createdAt);
      session.updatedAt = new Date(session.updatedAt);
      if (session.expiresAt) {
        session.expiresAt = new Date(session.expiresAt);
      }
      return session;
    } catch {
      return null;
    }
  }

  async updateSession(
    sessionId: string,
    updates: {
      title?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<AISession | null> {
    const session = await this.getSession(sessionId);
    if (!session) return null;

    if (updates.title !== undefined) {
      session.title = updates.title;
    }
    if (updates.metadata !== undefined) {
      session.metadata = { ...session.metadata, ...updates.metadata };
    }
    session.updatedAt = new Date();

    const sessionKey = KEYS.session(this.keyPrefix, sessionId);
    const ttl = await this.redis.ttl(sessionKey);

    if (ttl > 0) {
      await this.redis.setEx(sessionKey, ttl, JSON.stringify(session));
    } else {
      await this.redis.set(sessionKey, JSON.stringify(session));
    }

    return session;
  }

  async deleteSession(sessionId: string): Promise<boolean> {
    const session = await this.getSession(sessionId);
    if (!session) return false;

    const sessionKey = KEYS.session(this.keyPrefix, sessionId);
    const messagesKey = KEYS.messages(this.keyPrefix, sessionId);

    // Remove from user's session list
    if (session.userId) {
      const userKey = KEYS.userSessions(this.keyPrefix, session.userId);
      await this.redis.zRem(userKey, sessionId);
    }

    // Remove from global sessions list
    const allKey = KEYS.allSessions(this.keyPrefix);
    await this.redis.zRem(allKey, sessionId);

    // Delete session and messages
    await this.redis.del([sessionKey, messagesKey]);

    return true;
  }

  async listSessions(options?: SessionListOptions): Promise<SessionListResult> {
    const limit = options?.limit ?? 20;
    const offset = options?.offset ?? 0;
    const sortOrder = options?.sortOrder ?? 'desc';

    let key: string;
    if (options?.userId) {
      key = KEYS.userSessions(this.keyPrefix, options.userId);
    } else {
      key = KEYS.allSessions(this.keyPrefix);
    }

    // Get total count
    const total = await this.redis.zCard(key);

    // Get session IDs with pagination
    let sessionIds: string[];
    if (sortOrder === 'desc') {
      sessionIds = await this.redis.zRange(key, offset, offset + limit - 1, { REV: true });
    } else {
      sessionIds = await this.redis.zRange(key, offset, offset + limit - 1);
    }

    // Fetch session details
    const sessions: AISession[] = [];
    for (const id of sessionIds) {
      const session = await this.getSession(id);
      if (session) {
        sessions.push(session);
      }
    }

    return {
      sessions,
      total,
      hasMore: offset + limit < total,
    };
  }

  async addMessage(sessionId: string, message: AIChatMessage): Promise<void> {
    await this.addMessages(sessionId, [message]);
  }

  async addMessages(sessionId: string, messages: AIChatMessage[]): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const messagesKey = KEYS.messages(this.keyPrefix, sessionId);
    const sessionKey = KEYS.session(this.keyPrefix, sessionId);

    // Add messages to list
    for (const msg of messages) {
      await this.redis.rPush(messagesKey, JSON.stringify(msg));
    }

    // Trim to max messages
    const count = await this.redis.lLen(messagesKey);
    if (count > this.maxMessages) {
      await this.redis.lTrim(messagesKey, count - this.maxMessages, -1);
    }

    // Update session timestamp
    session.updatedAt = new Date();
    const ttl = await this.redis.ttl(sessionKey);
    if (ttl > 0) {
      await this.redis.setEx(sessionKey, ttl, JSON.stringify(session));
    }

    // Update messages TTL to match session
    if (ttl > 0) {
      await this.redis.expire(messagesKey, ttl);
    }
  }

  async getMessages(
    sessionId: string,
    options?: {
      limit?: number;
      offset?: number;
    },
  ): Promise<AIChatMessage[]> {
    const messagesKey = KEYS.messages(this.keyPrefix, sessionId);

    const start = options?.offset ?? 0;
    const end = options?.limit ? start + options.limit - 1 : -1;

    const data = await this.redis.lRange(messagesKey, start, end);

    return data.map((item) => {
      const msg = JSON.parse(item) as AIChatMessage;
      msg.createdAt = new Date(msg.createdAt);
      return msg;
    });
  }

  async getRecentMessages(sessionId: string, count: number): Promise<AIChatMessage[]> {
    const messagesKey = KEYS.messages(this.keyPrefix, sessionId);

    // Get last N messages
    const data = await this.redis.lRange(messagesKey, -count, -1);

    const messages = data.map((item) => {
      const msg = JSON.parse(item) as AIChatMessage;
      msg.createdAt = new Date(msg.createdAt);
      return msg;
    });

    // Optionally trim to token limit
    if (this.maxTokens > 0) {
      return trimMessagesToTokenLimit(messages, this.maxTokens);
    }

    return messages;
  }

  async clearMessages(sessionId: string): Promise<void> {
    const messagesKey = KEYS.messages(this.keyPrefix, sessionId);
    await this.redis.del(messagesKey);

    // Update session timestamp
    const session = await this.getSession(sessionId);
    if (session) {
      session.updatedAt = new Date();
      const sessionKey = KEYS.session(this.keyPrefix, sessionId);
      const ttl = await this.redis.ttl(sessionKey);
      if (ttl > 0) {
        await this.redis.setEx(sessionKey, ttl, JSON.stringify(session));
      }
    }
  }

  async getOrCreateSession(
    sessionId: string,
    options?: {
      userId?: string;
      title?: string;
      metadata?: Record<string, unknown>;
      ttl?: number;
    },
  ): Promise<AISession> {
    const existing = await this.getSession(sessionId);
    if (existing) {
      return existing;
    }

    return this.createSession({
      id: sessionId,
      ...options,
    });
  }

  async extendSession(sessionId: string, ttl: number): Promise<boolean> {
    const sessionKey = KEYS.session(this.keyPrefix, sessionId);
    const messagesKey = KEYS.messages(this.keyPrefix, sessionId);

    const exists = await this.redis.exists(sessionKey);
    if (!exists) return false;

    // Extend TTL for both session and messages
    await this.redis.expire(sessionKey, ttl);
    await this.redis.expire(messagesKey, ttl);

    // Update expiresAt in session data
    const session = await this.getSession(sessionId);
    if (session) {
      session.expiresAt = new Date(Date.now() + ttl * 1000);
      await this.redis.setEx(sessionKey, ttl, JSON.stringify(session));
    }

    return true;
  }

  async healthCheck(): Promise<boolean> {
    try {
      await RedisManager.ping();
      return true;
    } catch {
      return false;
    }
  }

  async getStats(): Promise<{
    totalSessions: number;
    totalMessages: number;
    oldestSession?: Date;
    newestSession?: Date;
  }> {
    const allKey = KEYS.allSessions(this.keyPrefix);

    const totalSessions = await this.redis.zCard(allKey);

    // Get oldest and newest
    const oldest = await this.redis.zRange(allKey, 0, 0, { BY: 'SCORE' });
    const newest = await this.redis.zRange(allKey, 0, 0, { REV: true, BY: 'SCORE' });

    // Build result object conditionally to satisfy exactOptionalPropertyTypes
    const result: {
      totalSessions: number;
      totalMessages: number;
      oldestSession?: Date;
      newestSession?: Date;
    } = {
      totalSessions,
      totalMessages: 0, // Counting total messages would be expensive
    };

    if (oldest.length > 0) {
      const score = await this.redis.zScore(allKey, oldest[0]!);
      if (score) {
        result.oldestSession = new Date(score);
      }
    }

    if (newest.length > 0) {
      const score = await this.redis.zScore(allKey, newest[0]!);
      if (score) {
        result.newestSession = new Date(score);
      }
    }

    return result;
  }

  async cleanup(): Promise<number> {
    // Redis handles TTL automatically, but we can clean up orphaned entries
    // from the session lists
    const allKey = KEYS.allSessions(this.keyPrefix);
    const sessionIds = await this.redis.zRange(allKey, 0, -1);

    let cleaned = 0;
    for (const id of sessionIds) {
      const sessionKey = KEYS.session(this.keyPrefix, id);
      const exists = await this.redis.exists(sessionKey);

      if (!exists) {
        await this.redis.zRem(allKey, id);
        cleaned++;
      }
    }

    return cleaned;
  }
}
