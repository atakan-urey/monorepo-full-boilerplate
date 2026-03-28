/**
 * Embedding Service Interface
 *
 * Common interface for all embedding providers (OpenAI, Anthropic, Cohere, etc.)
 */

import type { AIProvider, EmbeddingModel, TokenUsage } from '@boilerplate/types/ai';

// ============================================
// Configuration Types
// ============================================

export interface EmbeddingServiceConfig {
  provider: AIProvider;
  apiKey: string;
  model?: string;
  dimensions?: number;
  baseUrl?: string;
  maxRetries?: number;
  timeout?: number;
}

export interface OpenAIEmbeddingConfig extends EmbeddingServiceConfig {
  provider: 'openai';
  model?: 'text-embedding-3-small' | 'text-embedding-3-large' | 'text-embedding-ada-002';
  dimensions?: number; // Only for text-embedding-3-* models
}

export interface VoyageEmbeddingConfig extends EmbeddingServiceConfig {
  provider: 'anthropic'; // Voyage is recommended by Anthropic
  model?: 'voyage-3' | 'voyage-3-lite';
}

export interface CohereEmbeddingConfig extends EmbeddingServiceConfig {
  provider: 'gemini'; // Using gemini slot for Cohere
  model?: 'embed-english-v3.0' | 'embed-multilingual-v3.0';
  inputType?: 'search_document' | 'search_query' | 'classification' | 'clustering';
}

// ============================================
// Embedding Options
// ============================================

export interface EmbedOptions {
  /** Model to use (overrides config) */
  model?: EmbeddingModel | string;

  /** Number of dimensions (for models that support it) */
  dimensions?: number;

  /** Input type for Cohere models */
  inputType?: 'search_document' | 'search_query' | 'classification' | 'clustering';

  /** User identifier for tracking */
  user?: string;
}

export interface BatchEmbedOptions extends EmbedOptions {
  /** Batch size for processing */
  batchSize?: number;

  /** Whether to process in parallel */
  parallel?: boolean;

  /** Delay between batches in ms */
  delayBetweenBatches?: number;
}

// ============================================
// Embedding Result
// ============================================

export interface EmbeddingResult {
  embedding: number[];
  index: number;
}

export interface BatchEmbeddingResult {
  embeddings: EmbeddingResult[];
  model: string;
  usage?: TokenUsage;
  processingTimeMs?: number;
}

// ============================================
// Embedding Service Interface
// ============================================

export interface IEmbeddingService {
  /**
   * Get the provider name
   */
  readonly provider: AIProvider;

  /**
   * Get the default model
   */
  readonly model: string;

  /**
   * Get the embedding dimensions
   */
  readonly dimensions: number;

  /**
   * Generate embedding for a single text
   */
  embed(text: string, options?: EmbedOptions): Promise<number[]>;

  /**
   * Generate embeddings for multiple texts
   */
  embedBatch(texts: string[], options?: BatchEmbedOptions): Promise<BatchEmbeddingResult>;

  /**
   * Generate embedding for a query (may use different model/settings)
   */
  embedQuery(query: string, options?: EmbedOptions): Promise<number[]>;

  /**
   * Generate embeddings for documents (may use different settings than queries)
   */
  embedDocuments(documents: string[], options?: BatchEmbedOptions): Promise<BatchEmbeddingResult>;

  /**
   * Calculate cosine similarity between two embeddings
   */
  cosineSimilarity(a: number[], b: number[]): number;

  /**
   * Health check
   */
  healthCheck(): Promise<boolean>;
}

// ============================================
// Factory Type
// ============================================

export type EmbeddingServiceFactory = (config: EmbeddingServiceConfig) => IEmbeddingService;

// ============================================
// Utility Functions
// ============================================

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector dimensions must match: ${a.length} vs ${b.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    const aVal = a[i]!;
    const bVal = b[i]!;
    dotProduct += aVal * bVal;
    normA += aVal * aVal;
    normB += bVal * bVal;
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  if (magnitude === 0) return 0;

  return dotProduct / magnitude;
}

/**
 * Calculate euclidean distance between two vectors
 */
export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector dimensions must match: ${a.length} vs ${b.length}`);
  }

  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i]! - b[i]!;
    sum += diff * diff;
  }

  return Math.sqrt(sum);
}

/**
 * Normalize a vector to unit length
 */
export function normalizeVector(vector: number[]): number[] {
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (magnitude === 0) return vector;
  return vector.map((val) => val / magnitude);
}
