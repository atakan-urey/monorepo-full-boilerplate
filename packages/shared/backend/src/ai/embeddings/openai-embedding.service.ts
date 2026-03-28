/**
 * OpenAI Embedding Service
 *
 * Generates embeddings using OpenAI's text-embedding models.
 *
 * Supported models:
 * - text-embedding-3-small (1536 dims, cheapest, good quality)
 * - text-embedding-3-large (3072 dims, best quality)
 * - text-embedding-ada-002 (1536 dims, legacy)
 */

import type { AIProvider, TokenUsage } from '@boilerplate/types/ai';
import type {
  IEmbeddingService,
  OpenAIEmbeddingConfig,
  EmbedOptions,
  BatchEmbedOptions,
  BatchEmbeddingResult,
  EmbeddingResult,
} from './embedding.interface';
import { cosineSimilarity } from './embedding.interface';

// OpenAI API types
interface OpenAIEmbeddingResponse {
  object: 'list';
  data: Array<{
    object: 'embedding';
    embedding: number[];
    index: number;
  }>;
  model: string;
  usage: {
    prompt_tokens: number;
    total_tokens: number;
  };
}

interface OpenAIErrorResponse {
  error: {
    message: string;
    type: string;
    code: string;
  };
}

// Model dimensions
const MODEL_DIMENSIONS: Record<string, number> = {
  'text-embedding-3-small': 1536,
  'text-embedding-3-large': 3072,
  'text-embedding-ada-002': 1536,
};

// Max tokens per model (for reference)
// const MODEL_MAX_TOKENS: Record<string, number> = {
//   "text-embedding-3-small": 8191,
//   "text-embedding-3-large": 8191,
//   "text-embedding-ada-002": 8191,
// };

export class OpenAIEmbeddingService implements IEmbeddingService {
  readonly provider: AIProvider = 'openai';
  readonly model: string;
  readonly dimensions: number;

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly maxRetries: number;
  private readonly timeout: number;

  constructor(config: OpenAIEmbeddingConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model ?? 'text-embedding-3-small';
    this.baseUrl = config.baseUrl ?? 'https://api.openai.com/v1';
    this.maxRetries = config.maxRetries ?? 3;
    this.timeout = config.timeout ?? 30000;

    // Set dimensions based on model or custom config
    if (config.dimensions && this.model.startsWith('text-embedding-3')) {
      this.dimensions = config.dimensions;
    } else {
      this.dimensions = MODEL_DIMENSIONS[this.model] ?? 1536;
    }
  }

  async embed(text: string, options?: EmbedOptions): Promise<number[]> {
    const result = await this.embedBatch([text], options);
    const firstEmbedding = result.embeddings[0];
    if (!firstEmbedding) {
      throw new Error('No embedding returned from OpenAI API');
    }
    return firstEmbedding.embedding;
  }

  async embedBatch(texts: string[], options?: BatchEmbedOptions): Promise<BatchEmbeddingResult> {
    const startTime = Date.now();
    const model = options?.model ?? this.model;
    const batchSize = options?.batchSize ?? 100; // OpenAI supports up to 2048 inputs
    const delayBetweenBatches = options?.delayBetweenBatches ?? 0;

    const allEmbeddings: EmbeddingResult[] = [];
    const totalUsage: TokenUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };

    // Process in batches
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const response = await this.callApi(batch, model, options?.dimensions);

      // Map results with correct indices
      for (const item of response.data) {
        allEmbeddings.push({
          embedding: item.embedding,
          index: i + item.index,
        });
      }

      // Accumulate usage
      totalUsage.promptTokens += response.usage.prompt_tokens;
      totalUsage.totalTokens += response.usage.total_tokens;

      // Delay between batches if specified
      if (delayBetweenBatches > 0 && i + batchSize < texts.length) {
        await this.delay(delayBetweenBatches);
      }
    }

    // Sort by index to maintain order
    allEmbeddings.sort((a, b) => a.index - b.index);

    return {
      embeddings: allEmbeddings,
      model: model as string,
      usage: totalUsage,
      processingTimeMs: Date.now() - startTime,
    };
  }

  async embedQuery(query: string, options?: EmbedOptions): Promise<number[]> {
    // For OpenAI, query and document embeddings use the same method
    return this.embed(query, options);
  }

  async embedDocuments(
    documents: string[],
    options?: BatchEmbedOptions,
  ): Promise<BatchEmbeddingResult> {
    // For OpenAI, query and document embeddings use the same method
    return this.embedBatch(documents, options);
  }

  cosineSimilarity(a: number[], b: number[]): number {
    return cosineSimilarity(a, b);
  }

  async healthCheck(): Promise<boolean> {
    try {
      // Try to embed a simple text
      await this.embed('health check');
      return true;
    } catch {
      return false;
    }
  }

  // ============================================
  // Private Methods
  // ============================================

  private async callApi(
    inputs: string[],
    model: string,
    dimensions?: number,
  ): Promise<OpenAIEmbeddingResponse> {
    const url = `${this.baseUrl}/embeddings`;

    const body: Record<string, unknown> = {
      input: inputs,
      model,
    };

    // Add dimensions for text-embedding-3-* models
    if (dimensions && model.startsWith('text-embedding-3')) {
      body['dimensions'] = dimensions;
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorBody = (await response.json()) as OpenAIErrorResponse;
          const errorMessage = errorBody.error?.message ?? response.statusText;

          // Don't retry on 4xx errors (except 429)
          if (response.status >= 400 && response.status < 500 && response.status !== 429) {
            throw new Error(`OpenAI API error: ${errorMessage}`);
          }

          // Retry on 429 (rate limit) or 5xx errors
          lastError = new Error(`OpenAI API error (${response.status}): ${errorMessage}`);

          if (response.status === 429) {
            // Rate limited - wait longer
            await this.delay(Math.pow(2, attempt) * 1000);
          } else {
            await this.delay(Math.pow(2, attempt) * 500);
          }
          continue;
        }

        return (await response.json()) as OpenAIEmbeddingResponse;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          lastError = new Error(`OpenAI API timeout after ${this.timeout}ms`);
        } else {
          lastError = error instanceof Error ? error : new Error(String(error));
        }

        if (attempt < this.maxRetries - 1) {
          await this.delay(Math.pow(2, attempt) * 500);
        }
      }
    }

    throw lastError ?? new Error('OpenAI API call failed after retries');
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
