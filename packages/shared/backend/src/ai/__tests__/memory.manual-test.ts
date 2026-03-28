/**
 * Manual Test Script for Memory Service
 *
 * Run with: npx tsx src/ai/__tests__/memory.manual-test.ts
 *
 * Tests both BufferMemoryService (in-memory) and utility functions.
 * Redis tests require a running Redis instance.
 */

import type { AIChatMessage } from '@boilerplate/types/ai';
import {
  BufferMemoryService,
  generateSessionId,
  estimateMessageTokens,
  trimMessagesToTokenLimit,
  createMemoryService,
  createMemoryServiceAuto,
} from '../memory';

// Test helper
function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  console.log(`✓ ${message}`);
}

async function runTests(): Promise<void> {
  console.log('\n=== Unit Tests ===\n');

  // Test generateSessionId
  console.log('Testing generateSessionId...');
  const id1 = generateSessionId();
  const id2 = generateSessionId();
  assert(id1.startsWith('sess_'), "Session ID starts with 'sess_'");
  assert(id1 !== id2, 'Session IDs are unique');
  assert(id1.length > 15, 'Session ID has sufficient length');
  console.log(`  Generated IDs: ${id1}, ${id2}`);

  // Test estimateMessageTokens
  console.log('\nTesting estimateMessageTokens...');
  const messages: AIChatMessage[] = [
    { id: '1', role: 'user', content: 'Hello world', createdAt: new Date() }, // 11 chars
    { id: '2', role: 'assistant', content: 'Hi there!', createdAt: new Date() }, // 9 chars
  ];
  const tokens = estimateMessageTokens(messages);
  assert(tokens >= 4 && tokens <= 6, `Token estimate is reasonable: ${tokens}`);

  // Test trimMessagesToTokenLimit
  console.log('\nTesting trimMessagesToTokenLimit...');
  const longMessages: AIChatMessage[] = [
    { id: 'sys', role: 'system', content: 'You are a helpful assistant.', createdAt: new Date() },
    { id: '1', role: 'user', content: 'A'.repeat(100), createdAt: new Date() },
    { id: '2', role: 'assistant', content: 'B'.repeat(100), createdAt: new Date() },
    { id: '3', role: 'user', content: 'C'.repeat(100), createdAt: new Date() },
    { id: '4', role: 'assistant', content: 'D'.repeat(100), createdAt: new Date() },
  ];

  const trimmed = trimMessagesToTokenLimit(longMessages, 100);
  assert(trimmed.length < longMessages.length, 'Messages were trimmed');
  assert(trimmed[0]!.role === 'system', 'System message is preserved');
  console.log(`  Original: ${longMessages.length} messages, Trimmed: ${trimmed.length} messages`);

  console.log('\n=== Unit Tests Passed ===\n');

  // BufferMemoryService Tests
  console.log('=== BufferMemoryService Tests ===\n');

  const memory = new BufferMemoryService({
    type: 'buffer',
    maxMessages: 50,
    maxTokens: 4000,
    defaultTTL: 3600,
  });

  // Test createSession
  console.log('Testing createSession...');
  const session = await memory.createSession({
    userId: 'user-123',
    title: 'Test Chat',
    metadata: { theme: 'dark' },
  });
  assert(session.id.startsWith('sess_'), 'Session has valid ID');
  assert(session.userId === 'user-123', 'UserId is set');
  assert(session.title === 'Test Chat', 'Title is set');
  assert(session.metadata?.['theme'] === 'dark', 'Metadata is set');
  assert(session.messages.length === 0, 'Messages are empty initially');
  console.log(`  Created session: ${session.id}`);

  // Test getSession
  console.log('\nTesting getSession...');
  const retrieved = await memory.getSession(session.id);
  assert(retrieved !== null, 'Session was retrieved');
  assert(retrieved!.id === session.id, 'Retrieved session has correct ID');

  const notFound = await memory.getSession('nonexistent-id');
  assert(notFound === null, 'Nonexistent session returns null');

  // Test addMessage
  console.log('\nTesting addMessage...');
  await memory.addMessage(session.id, {
    id: 'msg-1',
    role: 'user',
    content: 'Hello!',
    createdAt: new Date(),
  });
  await memory.addMessage(session.id, {
    id: 'msg-2',
    role: 'assistant',
    content: 'Hi there! How can I help you?',
    createdAt: new Date(),
  });

  const msgs = await memory.getMessages(session.id);
  assert(msgs.length === 2, 'Two messages were added');
  assert(msgs[0]!.role === 'user', 'First message is from user');
  assert(msgs[1]!.role === 'assistant', 'Second message is from assistant');

  // Test addMessages (batch)
  console.log('\nTesting addMessages (batch)...');
  await memory.addMessages(session.id, [
    { id: 'msg-3', role: 'user', content: 'What is 2+2?', createdAt: new Date() },
    { id: 'msg-4', role: 'assistant', content: '2+2 equals 4.', createdAt: new Date() },
  ]);

  const allMsgs = await memory.getMessages(session.id);
  assert(allMsgs.length === 4, 'Four messages total');

  // Test getRecentMessages
  console.log('\nTesting getRecentMessages...');
  const recent = await memory.getRecentMessages(session.id, 2);
  assert(recent.length === 2, 'Got 2 recent messages');
  assert(recent[0]!.content === 'What is 2+2?', 'Recent messages are from the end');

  // Test updateSession
  console.log('\nTesting updateSession...');
  const updated = await memory.updateSession(session.id, {
    title: 'Updated Chat Title',
    metadata: { theme: 'light', newKey: 'value' },
  });
  assert(updated !== null, 'Session was updated');
  assert(updated!.title === 'Updated Chat Title', 'Title was updated');
  assert(updated!.metadata?.['theme'] === 'light', 'Metadata was merged');

  // Test listSessions
  console.log('\nTesting listSessions...');
  await memory.createSession({ userId: 'user-123', title: 'Chat 2' });
  await memory.createSession({ userId: 'user-456', title: 'Chat 3' });

  const allSessions = await memory.listSessions();
  assert(allSessions.total === 3, 'Total sessions is 3');

  const userSessions = await memory.listSessions({ userId: 'user-123' });
  assert(userSessions.total === 2, 'User-123 has 2 sessions');

  // Test clearMessages
  console.log('\nTesting clearMessages...');
  await memory.clearMessages(session.id);
  const clearedMsgs = await memory.getMessages(session.id);
  assert(clearedMsgs.length === 0, 'Messages were cleared');

  // Test getOrCreateSession
  console.log('\nTesting getOrCreateSession...');
  const existing = await memory.getOrCreateSession(session.id);
  assert(existing.id === session.id, 'Returns existing session');

  const newSession = await memory.getOrCreateSession('brand-new-id', {
    userId: 'user-789',
    title: 'New Chat',
  });
  assert(newSession.id === 'brand-new-id', 'Creates new session with specified ID');

  // Test getStats
  console.log('\nTesting getStats...');
  const stats = await memory.getStats();
  assert(stats.totalSessions >= 4, `Total sessions: ${stats.totalSessions}`);
  console.log(`  Stats: ${stats.totalSessions} sessions, ${stats.totalMessages} messages`);

  // Test healthCheck
  console.log('\nTesting healthCheck...');
  const healthy = await memory.healthCheck();
  assert(healthy === true, 'Health check passes');

  // Test deleteSession
  console.log('\nTesting deleteSession...');
  const deleted = await memory.deleteSession(session.id);
  assert(deleted === true, 'Session was deleted');

  const deletedSession = await memory.getSession(session.id);
  assert(deletedSession === null, 'Deleted session is not retrievable');

  console.log('\n=== BufferMemoryService Tests Passed ===\n');

  // Factory function tests
  console.log('=== Factory Function Tests ===\n');

  // Test createMemoryService
  console.log('Testing createMemoryService...');
  const bufferMem = createMemoryService({ type: 'buffer' });
  assert(bufferMem instanceof BufferMemoryService, 'Creates BufferMemoryService');

  // Test createMemoryServiceAuto
  console.log('\nTesting createMemoryServiceAuto...');
  const autoMem = createMemoryServiceAuto({
    redis: { type: 'buffer', keyPrefix: 'test:ai:memory', sessionTTL: 3600 },
    buffer: { type: 'buffer', maxMessages: 100 },
  });
  // In development (NODE_ENV !== "production"), should return BufferMemoryService
  assert(autoMem instanceof BufferMemoryService, 'Auto creates BufferMemoryService in dev');

  console.log('\n=== Factory Function Tests Passed ===\n');

  // Note about Redis tests
  console.log('=== Redis Tests ===\n');
  console.log('Redis tests require a running Redis instance.');
  console.log('To test Redis, start Redis with Docker:');
  console.log('  docker run -d -p 6379:6379 redis');
  console.log('\nThen set REDIS_URL=redis://localhost:6379 and uncomment Redis tests.\n');
}

// Run tests
runTests()
  .then(() => {
    console.log('All tests completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nTest failed:', error.message);
    process.exit(1);
  });
