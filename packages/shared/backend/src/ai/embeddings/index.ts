/**
 * Embedding Service Module
 *
 * Provides embedding generation for vector search and RAG.
 *
 * @example
 * ```typescript
 * import { createOpenAIEmbedding } from '@boilerplate/shared-backend/ai';
 *
 * const embedder = createOpenAIEmbedding({
 *   apiKey: process.env.OPENAI_API_KEY!,
 *   model: 'text-embedding-3-small',
 * });
 *
 * const embedding = await embedder.embed('Hello world');
 * const batchResult = await embedder.embedDocuments(['doc1', 'doc2']);
 * ```
 */

// Interface & Types
export type {
  IEmbeddingService,
  EmbeddingServiceConfig,
  OpenAIEmbeddingConfig,
  VoyageEmbeddingConfig,
  CohereEmbeddingConfig,
  EmbedOptions,
  BatchEmbedOptions,
  EmbeddingResult,
  BatchEmbeddingResult,
  EmbeddingServiceFactory,
} from './embedding.interface';

// Utility functions
export { cosineSimilarity, euclideanDistance, normalizeVector } from './embedding.interface';

// Implementations
export { OpenAIEmbeddingService } from './openai-embedding.service';

// Factory
export {
  createEmbeddingService,
  createOpenAIEmbedding,
  getModelDimensions,
  estimateTokenCount,
  chunkText,
} from './embedding.factory';
