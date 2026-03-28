/**
 * Embedding Service Factory
 *
 * Creates the appropriate embedding service based on configuration.
 */

import type {
  IEmbeddingService,
  EmbeddingServiceConfig,
  OpenAIEmbeddingConfig,
} from './embedding.interface';
import { OpenAIEmbeddingService } from './openai-embedding.service';

/**
 * Create an embedding service based on configuration
 */
export function createEmbeddingService(config: EmbeddingServiceConfig): IEmbeddingService {
  switch (config.provider) {
    case 'openai':
      return new OpenAIEmbeddingService(config as OpenAIEmbeddingConfig);

    case 'anthropic':
      // Voyage AI (recommended by Anthropic) - to be implemented
      throw new Error(
        'Voyage embedding service not implemented. Use OpenAI or add voyage-embedding.service.ts',
      );

    case 'gemini':
      // Google Gemini embeddings - to be implemented
      throw new Error('Gemini embedding service not implemented. Add gemini-embedding.service.ts');

    case 'ollama':
      // Local Ollama embeddings - to be implemented
      throw new Error('Ollama embedding service not implemented. Add ollama-embedding.service.ts');

    default:
      throw new Error(`Unknown embedding provider: ${config.provider}`);
  }
}

/**
 * Create OpenAI embedding service with sensible defaults
 */
export function createOpenAIEmbedding(options: {
  apiKey: string;
  model?: 'text-embedding-3-small' | 'text-embedding-3-large' | 'text-embedding-ada-002';
  dimensions?: number;
}): IEmbeddingService {
  const config: EmbeddingServiceConfig = {
    provider: 'openai',
    apiKey: options.apiKey,
    model: options.model ?? 'text-embedding-3-small',
  };
  if (options.dimensions !== undefined) {
    config.dimensions = options.dimensions;
  }
  return createEmbeddingService(config);
}

/**
 * Get default dimensions for a model
 */
export function getModelDimensions(model: string): number {
  const dimensions: Record<string, number> = {
    // OpenAI
    'text-embedding-3-small': 1536,
    'text-embedding-3-large': 3072,
    'text-embedding-ada-002': 1536,
    // Voyage
    'voyage-3': 1024,
    'voyage-3-lite': 512,
    // Cohere
    'embed-english-v3.0': 1024,
    'embed-multilingual-v3.0': 1024,
  };

  return dimensions[model] ?? 1536;
}

/**
 * Estimate token count for text (rough approximation)
 * OpenAI uses ~4 characters per token on average
 */
export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Chunk text into smaller pieces for embedding
 * Useful when text exceeds model's token limit
 */
export function chunkText(
  text: string,
  options: {
    maxTokens?: number;
    overlap?: number;
    separator?: string;
  } = {},
): string[] {
  const maxTokens = options.maxTokens ?? 8000;
  const overlap = options.overlap ?? 200;
  const separator = options.separator ?? ' ';

  const maxChars = maxTokens * 4; // Rough approximation
  // Ensure overlap doesn't exceed half of maxChars to prevent infinite loops
  const overlapChars = Math.min(overlap * 4, Math.floor(maxChars / 2));

  if (text.length <= maxChars) {
    return [text];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length);

    // Try to break at a separator (only if not at end of text)
    if (end < text.length) {
      const lastSeparator = text.lastIndexOf(separator, end);
      if (lastSeparator > start + maxChars / 2) {
        end = lastSeparator;
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    // Move forward, ensuring we always make progress
    const nextStart = end - overlapChars;
    start = nextStart > start ? nextStart : end;

    // Safety check to prevent infinite loops
    if (chunks.length > text.length / 2) {
      break;
    }
  }

  return chunks;
}
