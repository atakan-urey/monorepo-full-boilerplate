/**
 * Buffer Memory Service
 *
 * In-memory storage for AI conversation history.
 * Best for development and testing without Redis.
 *
 * Note: Data is lost when the process restarts.
 */

import type { AIChatMessage, MemoryType } from '@boilerplate/types/ai';
import type {
  IAIMemory,
  AISession,
  BufferMemoryConfig,
  SessionListOptions,
  SessionListResult,
} from './memory.interface';
import { generateSessionId, trimMessagesToTokenLimit } from './memory.interface';

export class BufferMemoryService implements IAIMemory {
  readonly type: MemoryType = 'buffer';

  private sessions: Map<string, AISession> = new Map();
  private messages: Map<string, AIChatMessage[]> = new Map();
  private userSessions: Map<string, Set<string>> = new Map();

  private readonly maxMessages: number;
  private readonly maxTokens: number;
  private readonly sessionTTL: number;

  constructor(config?: BufferMemoryConfig) {
    this.maxMessages = config?.maxMessages ?? 100;
    this.maxTokens = config?.maxTokens ?? 8000;
    this.sessionTTL = config?.defaultTTL ?? 86400; // 24 hours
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

    this.sessions.set(session.id, session);
    this.messages.set(session.id, []);

    // Track user sessions
    if (session.userId) {
      if (!this.userSessions.has(session.userId)) {
        this.userSessions.set(session.userId, new Set());
      }
      this.userSessions.get(session.userId)!.add(session.id);
    }

    // Note: Expiration is handled lazily:
    // - getSession() checks and removes expired sessions
    // - cleanup() batch removes all expired sessions
    // This approach is more testable and doesn't create many timers

    return { ...session };
  }

  async getSession(sessionId: string): Promise<AISession | null> {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    // Check expiration
    if (session.expiresAt && session.expiresAt < new Date()) {
      await this.deleteSession(sessionId);
      return null;
    }

    return { ...session };
  }

  async updateSession(
    sessionId: string,
    updates: {
      title?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<AISession | null> {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    if (updates.title !== undefined) {
      session.title = updates.title;
    }
    if (updates.metadata !== undefined) {
      session.metadata = { ...session.metadata, ...updates.metadata };
    }
    session.updatedAt = new Date();

    return { ...session };
  }

  async deleteSession(sessionId: string): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    // Remove from user sessions
    if (session.userId) {
      const userSet = this.userSessions.get(session.userId);
      if (userSet) {
        userSet.delete(sessionId);
        if (userSet.size === 0) {
          this.userSessions.delete(session.userId);
        }
      }
    }

    this.sessions.delete(sessionId);
    this.messages.delete(sessionId);

    return true;
  }

  async listSessions(options?: SessionListOptions): Promise<SessionListResult> {
    const limit = options?.limit ?? 20;
    const offset = options?.offset ?? 0;
    const sortOrder = options?.sortOrder ?? 'desc';
    const sortBy = options?.sortBy ?? 'updatedAt';

    let sessionIds: string[];

    if (options?.userId) {
      const userSet = this.userSessions.get(options.userId);
      sessionIds = userSet ? Array.from(userSet) : [];
    } else {
      sessionIds = Array.from(this.sessions.keys());
    }

    // Get sessions and sort
    let sessions = sessionIds
      .map((id) => this.sessions.get(id))
      .filter((s): s is AISession => s !== undefined);

    // Sort
    sessions.sort((a, b) => {
      const aVal = sortBy === 'createdAt' ? a.createdAt : a.updatedAt;
      const bVal = sortBy === 'createdAt' ? b.createdAt : b.updatedAt;
      return sortOrder === 'desc'
        ? bVal.getTime() - aVal.getTime()
        : aVal.getTime() - bVal.getTime();
    });

    const total = sessions.length;

    // Paginate
    sessions = sessions.slice(offset, offset + limit);

    return {
      sessions: sessions.map((s) => ({ ...s })),
      total,
      hasMore: offset + limit < total,
    };
  }

  async addMessage(sessionId: string, message: AIChatMessage): Promise<void> {
    await this.addMessages(sessionId, [message]);
  }

  async addMessages(sessionId: string, msgs: AIChatMessage[]): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    let messageList = this.messages.get(sessionId);
    if (!messageList) {
      messageList = [];
      this.messages.set(sessionId, messageList);
    }

    // Add messages
    messageList.push(...msgs);

    // Trim to max
    if (messageList.length > this.maxMessages) {
      messageList.splice(0, messageList.length - this.maxMessages);
    }

    // Update session
    session.updatedAt = new Date();
  }

  async getMessages(
    sessionId: string,
    options?: {
      limit?: number;
      offset?: number;
    },
  ): Promise<AIChatMessage[]> {
    const messageList = this.messages.get(sessionId) ?? [];

    const start = options?.offset ?? 0;
    const end = options?.limit ? start + options.limit : messageList.length;

    return messageList.slice(start, end).map((m) => ({ ...m }));
  }

  async getRecentMessages(sessionId: string, count: number): Promise<AIChatMessage[]> {
    const messageList = this.messages.get(sessionId) ?? [];
    const recent = messageList.slice(-count);

    // Optionally trim to token limit
    if (this.maxTokens > 0) {
      return trimMessagesToTokenLimit(recent, this.maxTokens);
    }

    return recent.map((m) => ({ ...m }));
  }

  async clearMessages(sessionId: string): Promise<void> {
    this.messages.set(sessionId, []);

    const session = this.sessions.get(sessionId);
    if (session) {
      session.updatedAt = new Date();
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
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    session.expiresAt = new Date(Date.now() + ttl * 1000);

    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true; // Always healthy for in-memory
  }

  async getStats(): Promise<{
    totalSessions: number;
    totalMessages: number;
    oldestSession?: Date;
    newestSession?: Date;
  }> {
    const sessions = Array.from(this.sessions.values());
    const totalMessages = Array.from(this.messages.values()).reduce(
      (sum, msgs) => sum + msgs.length,
      0,
    );

    // Build result object conditionally to satisfy exactOptionalPropertyTypes
    const result: {
      totalSessions: number;
      totalMessages: number;
      oldestSession?: Date;
      newestSession?: Date;
    } = {
      totalSessions: this.sessions.size,
      totalMessages,
    };

    if (sessions.length > 0) {
      const sorted = sessions.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      result.oldestSession = sorted[0]!.createdAt;
      result.newestSession = sorted[sorted.length - 1]!.createdAt;
    }

    return result;
  }

  async cleanup(): Promise<number> {
    const now = new Date();
    const expiredIds: string[] = [];

    // Collect expired session IDs first (safer than modifying during iteration)
    for (const [id, session] of this.sessions) {
      if (session.expiresAt && session.expiresAt < now) {
        expiredIds.push(id);
      }
    }

    // Delete collected sessions
    for (const id of expiredIds) {
      await this.deleteSession(id);
    }

    return expiredIds.length;
  }

  /**
   * Clear all data (for testing)
   */
  clear(): void {
    this.sessions.clear();
    this.messages.clear();
    this.userSessions.clear();
  }
}
