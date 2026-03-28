/**
 * AI Memory Interface
 *
 * Stores and retrieves conversation history for AI chat sessions.
 * Supports multiple backends: Redis (production), Buffer (development).
 */

import type { AIChatMessage, MemoryType, MemoryConfig } from '@boilerplate/types/ai';

// ============================================
// Configuration Types
// ============================================

export interface AIMemoryConfig extends MemoryConfig {
  /** Key prefix for storage */
  keyPrefix?: string;

  /** Default TTL in seconds (for Redis) */
  defaultTTL?: number;

  /** Maximum messages to keep in memory */
  maxMessages?: number;

  /** Maximum tokens to keep (estimated) */
  maxTokens?: number;
}

export interface RedisMemoryConfig extends AIMemoryConfig {
  type: 'buffer' | 'vector'; // Redis uses buffer type
  /** Redis key prefix */
  keyPrefix: string;

  /** Session TTL in seconds */
  sessionTTL?: number;
}

export interface BufferMemoryConfig extends AIMemoryConfig {
  type: 'buffer';
}

// ============================================
// Session Types
// ============================================

export interface AISession {
  /** Unique session ID */
  id: string;

  /** User ID (if authenticated) */
  userId?: string;

  /** Session title */
  title?: string;

  /** Conversation messages */
  messages: AIChatMessage[];

  /** Conversation summary (for summary memory) */
  summary?: string;

  /** Custom metadata */
  metadata?: Record<string, unknown>;

  /** Creation timestamp */
  createdAt: Date;

  /** Last update timestamp */
  updatedAt: Date;

  /** Expiration timestamp */
  expiresAt?: Date;
}

export interface SessionListOptions {
  /** Filter by user ID */
  userId?: string;

  /** Maximum results */
  limit?: number;

  /** Offset for pagination */
  offset?: number;

  /** Sort order */
  sortBy?: 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface SessionListResult {
  sessions: AISession[];
  total: number;
  hasMore: boolean;
}

// ============================================
// Memory Service Interface
// ============================================

export interface IAIMemory {
  /**
   * Get the memory type
   */
  readonly type: MemoryType;

  /**
   * Create a new session
   */
  createSession(options?: {
    id?: string;
    userId?: string;
    title?: string;
    metadata?: Record<string, unknown>;
    ttl?: number;
  }): Promise<AISession>;

  /**
   * Get a session by ID
   */
  getSession(sessionId: string): Promise<AISession | null>;

  /**
   * Update session metadata
   */
  updateSession(
    sessionId: string,
    updates: {
      title?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<AISession | null>;

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): Promise<boolean>;

  /**
   * List sessions (with optional filtering)
   */
  listSessions(options?: SessionListOptions): Promise<SessionListResult>;

  /**
   * Add a message to session
   */
  addMessage(sessionId: string, message: AIChatMessage): Promise<void>;

  /**
   * Add multiple messages to session
   */
  addMessages(sessionId: string, messages: AIChatMessage[]): Promise<void>;

  /**
   * Get messages from session
   */
  getMessages(
    sessionId: string,
    options?: {
      limit?: number;
      offset?: number;
    },
  ): Promise<AIChatMessage[]>;

  /**
   * Get last N messages (for context window)
   */
  getRecentMessages(sessionId: string, count: number): Promise<AIChatMessage[]>;

  /**
   * Clear messages from session (but keep session)
   */
  clearMessages(sessionId: string): Promise<void>;

  /**
   * Get or create session (useful for chat endpoints)
   */
  getOrCreateSession(
    sessionId: string,
    options?: {
      userId?: string;
      title?: string;
      metadata?: Record<string, unknown>;
      ttl?: number;
    },
  ): Promise<AISession>;

  /**
   * Extend session TTL
   */
  extendSession(sessionId: string, ttl: number): Promise<boolean>;

  /**
   * Search sessions by content (if supported)
   */
  searchSessions?(query: string, options?: SessionListOptions): Promise<SessionListResult>;

  /**
   * Get session statistics
   */
  getStats?(): Promise<{
    totalSessions: number;
    totalMessages: number;
    oldestSession?: Date;
    newestSession?: Date;
  }>;

  /**
   * Health check
   */
  healthCheck(): Promise<boolean>;

  /**
   * Cleanup expired sessions
   */
  cleanup?(): Promise<number>;
}

// ============================================
// Utility Functions
// ============================================

/**
 * Generate a unique session ID
 */
export function generateSessionId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `sess_${timestamp}_${random}`;
}

/**
 * Estimate token count for messages
 */
export function estimateMessageTokens(messages: AIChatMessage[]): number {
  return messages.reduce((total, msg) => {
    // Rough estimate: 4 chars per token
    return total + Math.ceil(msg.content.length / 4);
  }, 0);
}

/**
 * Trim messages to fit within token limit
 */
export function trimMessagesToTokenLimit(
  messages: AIChatMessage[],
  maxTokens: number,
): AIChatMessage[] {
  if (messages.length === 0) return [];

  // Always keep the system message if present
  const systemMsg = messages.find((m) => m.role === 'system');
  const otherMsgs = messages.filter((m) => m.role !== 'system');

  const systemTokens = systemMsg ? Math.ceil(systemMsg.content.length / 4) : 0;
  const availableTokens = maxTokens - systemTokens;

  // Take messages from the end (most recent)
  const result: AIChatMessage[] = [];
  let currentTokens = 0;

  for (let i = otherMsgs.length - 1; i >= 0; i--) {
    const msg = otherMsgs[i]!;
    const msgTokens = Math.ceil(msg.content.length / 4);

    if (currentTokens + msgTokens <= availableTokens) {
      result.unshift(msg);
      currentTokens += msgTokens;
    } else {
      break;
    }
  }

  // Add system message at the beginning if present
  if (systemMsg) {
    result.unshift(systemMsg);
  }

  return result;
}
