/**
 * AI Module
 *
 * Provides AI infrastructure for chat, RAG, embeddings, and agents.
 *
 * @module @boilerplate/shared-backend/ai
 *
 * @example
 * ```typescript
 * // Embeddings
 * import { createOpenAIEmbedding } from '@boilerplate/shared-backend/ai';
 *
 * const embedder = createOpenAIEmbedding({
 *   apiKey: process.env.OPENAI_API_KEY!,
 *   model: 'text-embedding-3-small',
 * });
 *
 * const embedding = await embedder.embed('Hello world');
 *
 * // Vector Store
 * import { createVectorStoreAuto } from '@boilerplate/shared-backend/ai';
 *
 * const vectorStore = createVectorStoreAuto({
 *   pgvector: { connectionString: '...', tableName: 'vectors', dimensions: 1536 },
 *   mongodbAtlas: { connectionString: '...', databaseName: 'ai', collectionName: 'vectors', indexName: 'vector_index', dimensions: 1536 },
 * });
 *
 * await vectorStore.connect();
 * await vectorStore.upsert('doc-1', embedding, { title: 'My Doc' }, 'Document content');
 * const results = await vectorStore.search(queryEmbedding, { topK: 5 });
 *
 * // Memory (Conversation History)
 * import { createMemoryServiceAuto } from '@boilerplate/shared-backend/ai';
 *
 * const memory = createMemoryServiceAuto({
 *   redis: { type: 'buffer', keyPrefix: 'ai:memory', sessionTTL: 86400 },
 *   buffer: { type: 'buffer', maxMessages: 100, maxTokens: 8000 },
 * });
 *
 * const session = await memory.createSession({ userId: 'user-123', title: 'Chat' });
 * await memory.addMessage(session.id, { id: 'msg-1', role: 'user', content: 'Hi!', createdAt: new Date() });
 * const messages = await memory.getRecentMessages(session.id, 10);
 * ```
 */

// ============================================
// Embeddings
// ============================================
export * from './embeddings';

// ============================================
// Vector Store
// ============================================
export * from './vector';

// ============================================
// Memory (Conversation History)
// ============================================
export * from './memory';
