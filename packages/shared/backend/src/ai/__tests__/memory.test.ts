/**
 * Memory Service Tests
 *
 * Unit tests for Buffer Memory Service (no external dependencies)
 */

import { BufferMemoryService } from '../memory/buffer-memory.service';
import type { AIChatMessage } from '@boilerplate/types/ai';

describe('BufferMemoryService', () => {
  let memoryService: BufferMemoryService;

  beforeEach(() => {
    memoryService = new BufferMemoryService({
      type: 'buffer',
      maxMessages: 100,
      maxTokens: 8000,
      defaultTTL: 3600, // 1 hour
    });
  });

  afterEach(() => {
    memoryService.clear();
  });

  describe('Session Management', () => {
    describe('createSession', () => {
      it('should create session with default values', async () => {
        const session = await memoryService.createSession();

        expect(session.id).toBeDefined();
        expect(session.messages).toEqual([]);
        expect(session.createdAt).toBeInstanceOf(Date);
        expect(session.updatedAt).toBeInstanceOf(Date);
        expect(session.expiresAt).toBeInstanceOf(Date);
      });

      it('should create session with custom id', async () => {
        const session = await memoryService.createSession({ id: 'custom-id' });

        expect(session.id).toBe('custom-id');
      });

      it('should create session with userId', async () => {
        const session = await memoryService.createSession({ userId: 'user123' });

        expect(session.userId).toBe('user123');
      });

      it('should create session with title and metadata', async () => {
        const session = await memoryService.createSession({
          title: 'Test Session',
          metadata: { theme: 'dark', language: 'tr' },
        });

        expect(session.title).toBe('Test Session');
        expect(session.metadata).toEqual({ theme: 'dark', language: 'tr' });
      });

      it('should set expiration based on TTL', async () => {
        const before = Date.now();
        const session = await memoryService.createSession({ ttl: 3600 });
        const after = Date.now();

        const expectedMin = before + 3600 * 1000;
        const expectedMax = after + 3600 * 1000;

        expect(session.expiresAt!.getTime()).toBeGreaterThanOrEqual(expectedMin);
        expect(session.expiresAt!.getTime()).toBeLessThanOrEqual(expectedMax);
      });
    });

    describe('getSession', () => {
      it('should return session by id', async () => {
        const created = await memoryService.createSession({ id: 'test-session' });
        const retrieved = await memoryService.getSession('test-session');

        expect(retrieved).toEqual(created);
      });

      it('should return null for non-existent session', async () => {
        const session = await memoryService.getSession('non-existent');

        expect(session).toBeNull();
      });

      it('should return null for expired session', async () => {
        // Create session with very short TTL
        const service = new BufferMemoryService({ type: 'buffer', defaultTTL: 0.001 }); // 1ms
        await service.createSession({ id: 'expiring-session', ttl: 0.001 });

        // Wait for expiration
        await new Promise((resolve) => setTimeout(resolve, 10));

        const session = await service.getSession('expiring-session');
        expect(session).toBeNull();
      });
    });

    describe('updateSession', () => {
      it('should update session title', async () => {
        await memoryService.createSession({ id: 'test-session', title: 'Original' });
        const updated = await memoryService.updateSession('test-session', { title: 'Updated' });

        expect(updated!.title).toBe('Updated');
      });

      it('should update session metadata', async () => {
        await memoryService.createSession({
          id: 'test-session',
          metadata: { key1: 'value1' },
        });

        const updated = await memoryService.updateSession('test-session', {
          metadata: { key2: 'value2' },
        });

        expect(updated!.metadata).toEqual({ key1: 'value1', key2: 'value2' });
      });

      it('should return null for non-existent session', async () => {
        const result = await memoryService.updateSession('non-existent', { title: 'New' });

        expect(result).toBeNull();
      });

      it('should update updatedAt timestamp', async () => {
        const session = await memoryService.createSession({ id: 'test-session' });
        const originalUpdatedAt = session.updatedAt;

        // Wait a bit to ensure different timestamp
        await new Promise((resolve) => setTimeout(resolve, 10));

        const updated = await memoryService.updateSession('test-session', { title: 'New' });

        expect(updated!.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
      });
    });

    describe('deleteSession', () => {
      it('should delete existing session', async () => {
        await memoryService.createSession({ id: 'test-session' });
        const result = await memoryService.deleteSession('test-session');

        expect(result).toBe(true);
        expect(await memoryService.getSession('test-session')).toBeNull();
      });

      it('should return false for non-existent session', async () => {
        const result = await memoryService.deleteSession('non-existent');

        expect(result).toBe(false);
      });

      it('should remove session from user sessions', async () => {
        await memoryService.createSession({ id: 'test-session', userId: 'user123' });
        await memoryService.deleteSession('test-session');

        const userSessions = await memoryService.listSessions({ userId: 'user123' });
        expect(userSessions.sessions).toHaveLength(0);
      });
    });

    describe('listSessions', () => {
      beforeEach(async () => {
        // Create multiple sessions
        await memoryService.createSession({ id: 'session1', userId: 'user1' });
        await new Promise((r) => setTimeout(r, 10));
        await memoryService.createSession({ id: 'session2', userId: 'user1' });
        await new Promise((r) => setTimeout(r, 10));
        await memoryService.createSession({ id: 'session3', userId: 'user2' });
      });

      it('should list all sessions', async () => {
        const result = await memoryService.listSessions();

        expect(result.sessions).toHaveLength(3);
        expect(result.total).toBe(3);
      });

      it('should filter by userId', async () => {
        const result = await memoryService.listSessions({ userId: 'user1' });

        expect(result.sessions).toHaveLength(2);
        expect(result.sessions.every((s) => s.userId === 'user1')).toBe(true);
      });

      it('should paginate results', async () => {
        const page1 = await memoryService.listSessions({ limit: 2, offset: 0 });
        const page2 = await memoryService.listSessions({ limit: 2, offset: 2 });

        expect(page1.sessions).toHaveLength(2);
        expect(page1.hasMore).toBe(true);
        expect(page2.sessions).toHaveLength(1);
        expect(page2.hasMore).toBe(false);
      });

      it('should sort by createdAt desc by default', async () => {
        const result = await memoryService.listSessions({ sortBy: 'createdAt', sortOrder: 'desc' });

        expect(result.sessions[0]!.id).toBe('session3'); // Most recent
        expect(result.sessions[2]!.id).toBe('session1'); // Oldest
      });

      it('should sort by createdAt asc', async () => {
        const result = await memoryService.listSessions({ sortBy: 'createdAt', sortOrder: 'asc' });

        expect(result.sessions[0]!.id).toBe('session1'); // Oldest
        expect(result.sessions[2]!.id).toBe('session3'); // Most recent
      });
    });

    describe('getOrCreateSession', () => {
      it('should return existing session', async () => {
        await memoryService.createSession({ id: 'existing', title: 'Original' });
        const result = await memoryService.getOrCreateSession('existing', { title: 'New' });

        expect(result.id).toBe('existing');
        expect(result.title).toBe('Original'); // Should not change
      });

      it('should create new session if not exists', async () => {
        const result = await memoryService.getOrCreateSession('new-session', {
          userId: 'user123',
          title: 'New Session',
        });

        expect(result.id).toBe('new-session');
        expect(result.userId).toBe('user123');
        expect(result.title).toBe('New Session');
      });
    });

    describe('extendSession', () => {
      it('should extend session expiration', async () => {
        const session = await memoryService.createSession({ id: 'test-session', ttl: 60 });
        const originalExpiry = session.expiresAt!.getTime();

        await new Promise((r) => setTimeout(r, 10));

        const result = await memoryService.extendSession('test-session', 3600);

        expect(result).toBe(true);

        const updated = await memoryService.getSession('test-session');
        expect(updated!.expiresAt!.getTime()).toBeGreaterThan(originalExpiry);
      });

      it('should return false for non-existent session', async () => {
        const result = await memoryService.extendSession('non-existent', 3600);

        expect(result).toBe(false);
      });
    });
  });

  describe('Message Management', () => {
    let sessionId: string;

    beforeEach(async () => {
      const session = await memoryService.createSession();
      sessionId = session.id;
    });

    describe('addMessage', () => {
      it('should add message to session', async () => {
        const message: AIChatMessage = {
          id: 'msg1',
          role: 'user',
          content: 'Hello',
          createdAt: new Date(),
        };

        await memoryService.addMessage(sessionId, message);
        const messages = await memoryService.getMessages(sessionId);

        expect(messages).toHaveLength(1);
        expect(messages[0]!.content).toBe('Hello');
      });

      it('should throw for non-existent session', async () => {
        const message: AIChatMessage = {
          id: 'msg1',
          role: 'user',
          content: 'Hello',
          createdAt: new Date(),
        };

        await expect(memoryService.addMessage('non-existent', message)).rejects.toThrow(
          'Session not found',
        );
      });
    });

    describe('addMessages', () => {
      it('should add multiple messages', async () => {
        const messages: AIChatMessage[] = [
          { id: 'msg1', role: 'user', content: 'Hello', createdAt: new Date() },
          { id: 'msg2', role: 'assistant', content: 'Hi!', createdAt: new Date() },
        ];

        await memoryService.addMessages(sessionId, messages);
        const result = await memoryService.getMessages(sessionId);

        expect(result).toHaveLength(2);
      });

      it('should trim messages when exceeding maxMessages', async () => {
        const service = new BufferMemoryService({ type: 'buffer', maxMessages: 5 });
        const session = await service.createSession();

        // Add 10 messages
        const messages: AIChatMessage[] = Array.from({ length: 10 }, (_, i) => ({
          id: `msg${i}`,
          role: 'user' as const,
          content: `Message ${i}`,
          createdAt: new Date(),
        }));

        await service.addMessages(session.id, messages);
        const result = await service.getMessages(session.id);

        expect(result).toHaveLength(5);
        expect(result[0]!.content).toBe('Message 5'); // Oldest kept
        expect(result[4]!.content).toBe('Message 9'); // Newest
      });
    });

    describe('getMessages', () => {
      beforeEach(async () => {
        const messages: AIChatMessage[] = Array.from({ length: 10 }, (_, i) => ({
          id: `msg${i}`,
          role: 'user' as const,
          content: `Message ${i}`,
          createdAt: new Date(),
        }));
        await memoryService.addMessages(sessionId, messages);
      });

      it('should return all messages', async () => {
        const messages = await memoryService.getMessages(sessionId);

        expect(messages).toHaveLength(10);
      });

      it('should return messages with limit', async () => {
        const messages = await memoryService.getMessages(sessionId, { limit: 5 });

        expect(messages).toHaveLength(5);
        expect(messages[0]!.content).toBe('Message 0');
      });

      it('should return messages with offset', async () => {
        const messages = await memoryService.getMessages(sessionId, { offset: 5 });

        expect(messages).toHaveLength(5);
        expect(messages[0]!.content).toBe('Message 5');
      });

      it('should return messages with limit and offset', async () => {
        const messages = await memoryService.getMessages(sessionId, { limit: 3, offset: 2 });

        expect(messages).toHaveLength(3);
        expect(messages[0]!.content).toBe('Message 2');
        expect(messages[2]!.content).toBe('Message 4');
      });

      it('should return empty array for non-existent session', async () => {
        const messages = await memoryService.getMessages('non-existent');

        expect(messages).toEqual([]);
      });
    });

    describe('getRecentMessages', () => {
      beforeEach(async () => {
        const messages: AIChatMessage[] = Array.from({ length: 10 }, (_, i) => ({
          id: `msg${i}`,
          role: 'user' as const,
          content: `Message ${i}`,
          createdAt: new Date(),
        }));
        await memoryService.addMessages(sessionId, messages);
      });

      it('should return recent messages', async () => {
        const messages = await memoryService.getRecentMessages(sessionId, 3);

        expect(messages).toHaveLength(3);
        expect(messages[0]!.content).toBe('Message 7');
        expect(messages[2]!.content).toBe('Message 9');
      });

      it('should return all if count > total', async () => {
        const messages = await memoryService.getRecentMessages(sessionId, 20);

        expect(messages).toHaveLength(10);
      });
    });

    describe('clearMessages', () => {
      it('should clear all messages from session', async () => {
        await memoryService.addMessage(sessionId, {
          id: 'msg1',
          role: 'user',
          content: 'Hello',
          createdAt: new Date(),
        });

        await memoryService.clearMessages(sessionId);
        const messages = await memoryService.getMessages(sessionId);

        expect(messages).toHaveLength(0);
      });
    });
  });

  describe('Health and Stats', () => {
    describe('healthCheck', () => {
      it('should return true for buffer memory', async () => {
        const isHealthy = await memoryService.healthCheck();

        expect(isHealthy).toBe(true);
      });
    });

    describe('getStats', () => {
      it('should return empty stats for new service', async () => {
        const stats = await memoryService.getStats();

        expect(stats.totalSessions).toBe(0);
        expect(stats.totalMessages).toBe(0);
        expect(stats.oldestSession).toBeUndefined();
        expect(stats.newestSession).toBeUndefined();
      });

      it('should return correct stats', async () => {
        // Create sessions
        const session1 = await memoryService.createSession();
        await new Promise((r) => setTimeout(r, 10));
        const session2 = await memoryService.createSession();

        // Add messages
        await memoryService.addMessages(session1.id, [
          { id: 'm1', role: 'user', content: 'Hello', createdAt: new Date() },
          { id: 'm2', role: 'assistant', content: 'Hi!', createdAt: new Date() },
        ]);
        await memoryService.addMessage(session2.id, {
          id: 'm3',
          role: 'user',
          content: 'Test',
          createdAt: new Date(),
        });

        const stats = await memoryService.getStats();

        expect(stats.totalSessions).toBe(2);
        expect(stats.totalMessages).toBe(3);
        expect(stats.oldestSession).toEqual(session1.createdAt);
        expect(stats.newestSession).toEqual(session2.createdAt);
      });
    });

    describe('cleanup', () => {
      it('should remove expired sessions', async () => {
        const service = new BufferMemoryService({ type: 'buffer', defaultTTL: 0.001 }); // 1ms TTL

        await service.createSession({ id: 'session1', ttl: 0.001 });
        await service.createSession({ id: 'session2', ttl: 0.001 });

        // Wait for expiration
        await new Promise((r) => setTimeout(r, 20));

        const cleaned = await service.cleanup();

        expect(cleaned).toBe(2);
        expect(await service.getSession('session1')).toBeNull();
        expect(await service.getSession('session2')).toBeNull();
      });

      it('should not remove non-expired sessions', async () => {
        await memoryService.createSession({ id: 'session1', ttl: 3600 });

        const cleaned = await memoryService.cleanup();

        expect(cleaned).toBe(0);
        expect(await memoryService.getSession('session1')).not.toBeNull();
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle concurrent session creation', async () => {
      const promises = Array.from({ length: 10 }, (_, i) =>
        memoryService.createSession({ id: `concurrent-${i}` }),
      );

      const sessions = await Promise.all(promises);

      expect(sessions).toHaveLength(10);
      expect(new Set(sessions.map((s) => s.id)).size).toBe(10);
    });

    it('should handle concurrent message addition', async () => {
      const session = await memoryService.createSession();

      const promises = Array.from({ length: 10 }, (_, i) =>
        memoryService.addMessage(session.id, {
          id: `msg${i}`,
          role: 'user',
          content: `Message ${i}`,
          createdAt: new Date(),
        }),
      );

      await Promise.all(promises);

      const messages = await memoryService.getMessages(session.id);
      expect(messages).toHaveLength(10);
    });

    it('should isolate sessions by user', async () => {
      await memoryService.createSession({ id: 's1', userId: 'user1' });
      await memoryService.createSession({ id: 's2', userId: 'user1' });
      await memoryService.createSession({ id: 's3', userId: 'user2' });

      const user1Sessions = await memoryService.listSessions({ userId: 'user1' });
      const user2Sessions = await memoryService.listSessions({ userId: 'user2' });

      expect(user1Sessions.sessions).toHaveLength(2);
      expect(user2Sessions.sessions).toHaveLength(1);
    });

    it('should add messages to session without existing message list', async () => {
      // Create session but don't add any messages yet
      const session = await memoryService.createSession({ id: 'fresh-session' });

      // First addMessages call should create the message list
      await memoryService.addMessages(session.id, [
        { id: 'm1', role: 'user', content: 'First message', createdAt: new Date() },
      ]);

      const messages = await memoryService.getMessages(session.id);
      expect(messages).toHaveLength(1);
      expect(messages[0]?.content).toBe('First message');
    });

    it('should return recent messages without token trimming when maxTokens is 0', async () => {
      const serviceNoTokenLimit = new BufferMemoryService({
        type: 'buffer',
        maxMessages: 100,
        maxTokens: 0, // Disable token limit
      });

      const session = await serviceNoTokenLimit.createSession();
      await serviceNoTokenLimit.addMessages(session.id, [
        { id: 'm1', role: 'user', content: 'Message 1', createdAt: new Date() },
        { id: 'm2', role: 'assistant', content: 'Response 1', createdAt: new Date() },
        { id: 'm3', role: 'user', content: 'Message 2', createdAt: new Date() },
      ]);

      const recent = await serviceNoTokenLimit.getRecentMessages(session.id, 2);
      expect(recent).toHaveLength(2);
      expect(recent[0]?.content).toBe('Response 1');
      expect(recent[1]?.content).toBe('Message 2');
    });
  });
});

// ============================================================
// Memory Factory Tests
// ============================================================

import { createMemoryService, createMemoryServiceAuto, RedisMemoryService } from '../memory';

// Mock RedisMemoryService to avoid actual Redis connection
jest.mock('../memory/redis-memory.service', () => {
  return {
    RedisMemoryService: jest.fn().mockImplementation(() => ({
      healthCheck: jest.fn().mockResolvedValue(true),
    })),
  };
});

describe('Memory Factory Functions', () => {
  describe('createMemoryService', () => {
    it('should create buffer memory service', () => {
      const service = createMemoryService({ type: 'buffer' });
      expect(service).toBeInstanceOf(BufferMemoryService);
    });

    it('should create buffer memory service with config', () => {
      const service = createMemoryService({
        type: 'buffer',
        config: { type: 'buffer', maxMessages: 50 },
      });
      expect(service).toBeInstanceOf(BufferMemoryService);
    });

    it('should throw for unknown memory type', () => {
      expect(() => createMemoryService({ type: 'unknown' as any })).toThrow(
        'Unknown memory type: unknown',
      );
    });

    it('should create redis memory service (mocked)', () => {
      createMemoryService({
        type: 'redis',
        config: { type: 'redis', host: 'localhost', port: 6379 },
      });
      // RedisMemoryService is mocked, so we just verify it was called
      expect(RedisMemoryService).toHaveBeenCalledWith({
        type: 'redis',
        host: 'localhost',
        port: 6379,
      });
    });
  });

  describe('createMemoryServiceAuto', () => {
    const originalEnv = process.env['NODE_ENV'];

    beforeEach(() => {
      jest.clearAllMocks();
    });

    afterEach(() => {
      process.env['NODE_ENV'] = originalEnv;
    });

    it('should create buffer memory in development', () => {
      process.env['NODE_ENV'] = 'development';

      const service = createMemoryServiceAuto({
        redis: { type: 'redis', host: 'localhost', port: 6379 },
        buffer: { type: 'buffer', maxMessages: 100 },
      });

      expect(service).toBeInstanceOf(BufferMemoryService);
    });

    it('should create buffer memory in test', () => {
      process.env['NODE_ENV'] = 'test';

      const service = createMemoryServiceAuto({
        redis: { type: 'redis', host: 'localhost', port: 6379 },
      });

      expect(service).toBeInstanceOf(BufferMemoryService);
    });

    it('should create redis memory in production (mocked)', () => {
      process.env['NODE_ENV'] = 'production';

      createMemoryServiceAuto({
        redis: { type: 'redis', host: 'prod-redis', port: 6379 },
        buffer: { type: 'buffer' },
      });

      // RedisMemoryService is mocked
      expect(RedisMemoryService).toHaveBeenCalledWith({
        type: 'redis',
        host: 'prod-redis',
        port: 6379,
      });
    });
  });
});

// ============================================================
// Memory Interface Helper Functions Tests
// ============================================================

import {
  generateSessionId,
  estimateMessageTokens,
  trimMessagesToTokenLimit,
} from '../memory/memory.interface';

describe('Memory Interface Helpers', () => {
  describe('generateSessionId', () => {
    it('should generate unique session ids', () => {
      const id1 = generateSessionId();
      const id2 = generateSessionId();

      expect(id1).toMatch(/^sess_[a-z0-9]+_[a-z0-9]+$/);
      expect(id2).toMatch(/^sess_[a-z0-9]+_[a-z0-9]+$/);
      expect(id1).not.toBe(id2);
    });

    it('should start with sess_ prefix', () => {
      const id = generateSessionId();
      expect(id.startsWith('sess_')).toBe(true);
    });
  });

  describe('estimateMessageTokens', () => {
    it('should return 0 for empty messages', () => {
      const tokens = estimateMessageTokens([]);
      expect(tokens).toBe(0);
    });

    it('should estimate tokens based on content length', () => {
      const messages: AIChatMessage[] = [
        { id: '1', role: 'user', content: 'Hello', createdAt: new Date() }, // 5 chars = 2 tokens
        { id: '2', role: 'assistant', content: 'Hi there!', createdAt: new Date() }, // 9 chars = 3 tokens
      ];

      const tokens = estimateMessageTokens(messages);
      // 5/4 = 2 (ceil), 9/4 = 3 (ceil) = 5 total
      expect(tokens).toBe(5);
    });

    it('should handle long messages', () => {
      const longContent = 'a'.repeat(1000);
      const messages: AIChatMessage[] = [
        { id: '1', role: 'user', content: longContent, createdAt: new Date() },
      ];

      const tokens = estimateMessageTokens(messages);
      expect(tokens).toBe(250); // 1000/4 = 250
    });
  });

  describe('trimMessagesToTokenLimit', () => {
    it('should return empty array for empty messages', () => {
      const result = trimMessagesToTokenLimit([], 100);
      expect(result).toEqual([]);
    });

    it('should keep all messages if within limit', () => {
      const messages: AIChatMessage[] = [
        { id: '1', role: 'user', content: 'Hello', createdAt: new Date() },
        { id: '2', role: 'assistant', content: 'Hi!', createdAt: new Date() },
      ];

      const result = trimMessagesToTokenLimit(messages, 100);
      expect(result).toHaveLength(2);
    });

    it('should trim oldest messages when exceeding limit', () => {
      const messages: AIChatMessage[] = [
        { id: '1', role: 'user', content: 'a'.repeat(40), createdAt: new Date() }, // 10 tokens
        { id: '2', role: 'assistant', content: 'b'.repeat(40), createdAt: new Date() }, // 10 tokens
        { id: '3', role: 'user', content: 'c'.repeat(40), createdAt: new Date() }, // 10 tokens
      ];

      // Allow only 15 tokens - should keep only the last message
      const result = trimMessagesToTokenLimit(messages, 15);
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe('3');
    });

    it('should always keep system message', () => {
      const messages: AIChatMessage[] = [
        { id: 'sys', role: 'system', content: 'You are helpful', createdAt: new Date() }, // ~4 tokens
        { id: '1', role: 'user', content: 'a'.repeat(100), createdAt: new Date() }, // 25 tokens
        { id: '2', role: 'assistant', content: 'b'.repeat(100), createdAt: new Date() }, // 25 tokens
        { id: '3', role: 'user', content: 'c'.repeat(20), createdAt: new Date() }, // 5 tokens
      ];

      // Allow 15 tokens total - system (4) + recent message (5) = 9 tokens
      const result = trimMessagesToTokenLimit(messages, 15);
      expect(result.some((m) => m.role === 'system')).toBe(true);
      expect(result[0]?.role).toBe('system');
    });

    it('should break when message exceeds remaining budget', () => {
      const messages: AIChatMessage[] = [
        { id: '1', role: 'user', content: 'a'.repeat(80), createdAt: new Date() }, // 20 tokens
        { id: '2', role: 'assistant', content: 'b'.repeat(80), createdAt: new Date() }, // 20 tokens
        { id: '3', role: 'user', content: 'c'.repeat(40), createdAt: new Date() }, // 10 tokens
      ];

      // Allow 25 tokens - should fit msg3 (10) but not msg2 (20)
      const result = trimMessagesToTokenLimit(messages, 25);
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe('3');
    });
  });
});
