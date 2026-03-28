/**
 * Embedding Service Tests
 *
 * Unit tests for embedding utilities
 * Integration tests for OpenAI (requires OPENAI_API_KEY env var)
 */

import {
  cosineSimilarity,
  euclideanDistance,
  normalizeVector,
  chunkText,
  estimateTokenCount,
  getModelDimensions,
  createOpenAIEmbedding,
  createEmbeddingService,
  OpenAIEmbeddingService,
} from '../embeddings';

describe('Embedding Utilities', () => {
  describe('cosineSimilarity', () => {
    it('should return 1 for identical vectors', () => {
      const a = [1, 2, 3];
      const b = [1, 2, 3];
      expect(cosineSimilarity(a, b)).toBeCloseTo(1, 5);
    });

    it('should return 0 for orthogonal vectors', () => {
      const a = [1, 0, 0];
      const b = [0, 1, 0];
      expect(cosineSimilarity(a, b)).toBeCloseTo(0, 5);
    });

    it('should return -1 for opposite vectors', () => {
      const a = [1, 2, 3];
      const b = [-1, -2, -3];
      expect(cosineSimilarity(a, b)).toBeCloseTo(-1, 5);
    });

    it('should handle normalized vectors correctly', () => {
      const a = normalizeVector([1, 2, 3]);
      const b = normalizeVector([4, 5, 6]);
      const similarity = cosineSimilarity(a, b);
      expect(similarity).toBeGreaterThan(0.9); // Similar direction
      expect(similarity).toBeLessThanOrEqual(1);
    });

    it('should throw for mismatched dimensions', () => {
      const a = [1, 2, 3];
      const b = [1, 2];
      expect(() => cosineSimilarity(a, b)).toThrow('Vector dimensions must match');
    });

    it('should return 0 for zero vectors', () => {
      const a = [0, 0, 0];
      const b = [1, 2, 3];
      expect(cosineSimilarity(a, b)).toBe(0);
    });
  });

  describe('euclideanDistance', () => {
    it('should return 0 for identical vectors', () => {
      const a = [1, 2, 3];
      const b = [1, 2, 3];
      expect(euclideanDistance(a, b)).toBe(0);
    });

    it('should calculate correct distance', () => {
      const a = [0, 0];
      const b = [3, 4];
      expect(euclideanDistance(a, b)).toBe(5); // 3-4-5 triangle
    });

    it('should throw for mismatched dimensions', () => {
      const a = [1, 2, 3];
      const b = [1, 2];
      expect(() => euclideanDistance(a, b)).toThrow('Vector dimensions must match');
    });
  });

  describe('normalizeVector', () => {
    it('should normalize vector to unit length', () => {
      const v = [3, 4];
      const normalized = normalizeVector(v);
      const magnitude = Math.sqrt(normalized.reduce((sum, val) => sum + val * val, 0));
      expect(magnitude).toBeCloseTo(1, 5);
    });

    it('should handle zero vector', () => {
      const v = [0, 0, 0];
      const normalized = normalizeVector(v);
      expect(normalized).toEqual([0, 0, 0]);
    });

    it('should preserve direction', () => {
      const v = [2, 4, 6];
      const normalized = normalizeVector(v);
      // Ratios should be preserved: 1:2:3
      expect(normalized[1]! / normalized[0]!).toBeCloseTo(2, 5);
      expect(normalized[2]! / normalized[0]!).toBeCloseTo(3, 5);
    });
  });

  describe('chunkText', () => {
    it('should not chunk short text', () => {
      const text = 'Hello world';
      const chunks = chunkText(text);
      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toBe('Hello world');
    });

    it('should chunk long text', () => {
      const text = 'A'.repeat(40000); // ~10000 tokens
      const chunks = chunkText(text, { maxTokens: 2000 });
      expect(chunks.length).toBeGreaterThan(1);
    });

    it('should break at separator when possible', () => {
      const text = 'First sentence. Second sentence. Third sentence.';
      const chunks = chunkText(text, { maxTokens: 10, separator: '. ' });
      expect(chunks.length).toBeGreaterThan(1);
    });
  });

  describe('estimateTokenCount', () => {
    it('should estimate roughly 4 chars per token', () => {
      const text = 'Hello world'; // 11 chars -> ~3 tokens
      const estimate = estimateTokenCount(text);
      expect(estimate).toBeGreaterThanOrEqual(2);
      expect(estimate).toBeLessThanOrEqual(4);
    });
  });

  describe('getModelDimensions', () => {
    it('should return correct dimensions for OpenAI models', () => {
      expect(getModelDimensions('text-embedding-3-small')).toBe(1536);
      expect(getModelDimensions('text-embedding-3-large')).toBe(3072);
      expect(getModelDimensions('text-embedding-ada-002')).toBe(1536);
    });

    it('should return default for unknown models', () => {
      expect(getModelDimensions('unknown-model')).toBe(1536);
    });
  });
});

// Integration tests - requires OPENAI_API_KEY
describe('OpenAI Embedding Service (Integration)', () => {
  const apiKey = process.env['OPENAI_API_KEY'];
  const skipMessage = 'Skipping: OPENAI_API_KEY not set';

  const runIntegration = apiKey ? describe : describe.skip;

  runIntegration('with API key', () => {
    const embedder = apiKey
      ? createOpenAIEmbedding({ apiKey, model: 'text-embedding-3-small' })
      : null;

    it('should embed single text', async () => {
      if (!embedder) throw new Error(skipMessage);

      const embedding = await embedder.embed('Hello world');

      expect(Array.isArray(embedding)).toBe(true);
      expect(embedding.length).toBe(1536); // text-embedding-3-small default
      expect(embedding.every((v) => typeof v === 'number')).toBe(true);
    }, 30000);

    it('should embed batch of texts', async () => {
      if (!embedder) throw new Error(skipMessage);

      const texts = ['Hello', 'World', 'Test'];
      const result = await embedder.embedBatch(texts);

      expect(result.embeddings).toHaveLength(3);
      expect(result.model).toBe('text-embedding-3-small');
      expect(result.usage).toBeDefined();
      expect(result.usage!.totalTokens).toBeGreaterThan(0);
    }, 30000);

    it('should calculate similarity correctly', async () => {
      if (!embedder) throw new Error(skipMessage);

      const [embA, embB, embC] = await Promise.all([
        embedder.embed('I love programming'),
        embedder.embed('I enjoy coding'),
        embedder.embed('The weather is nice today'),
      ]);

      const simAB = embedder.cosineSimilarity(embA, embB);
      const simAC = embedder.cosineSimilarity(embA, embC);

      // Similar sentences should have higher similarity
      expect(simAB).toBeGreaterThan(simAC);
      expect(simAB).toBeGreaterThan(0.7); // High similarity
    }, 60000);

    it('should pass health check', async () => {
      if (!embedder) throw new Error(skipMessage);

      const isHealthy = await embedder.healthCheck();
      expect(isHealthy).toBe(true);
    }, 30000);
  });

  if (!apiKey) {
    it.skip(skipMessage, () => {});
  }
});

// ============================================================
// Embedding Factory Tests
// ============================================================

describe('Embedding Factory', () => {
  describe('createEmbeddingService', () => {
    it('should create OpenAI embedding service', () => {
      const service = createEmbeddingService({
        provider: 'openai',
        apiKey: 'test-api-key',
        model: 'text-embedding-3-small',
      });

      expect(service).toBeInstanceOf(OpenAIEmbeddingService);
    });

    it('should throw for anthropic provider (not implemented)', () => {
      expect(() =>
        createEmbeddingService({
          provider: 'anthropic',
          apiKey: 'test-key',
        } as any),
      ).toThrow('Voyage embedding service not implemented');
    });

    it('should throw for gemini provider (not implemented)', () => {
      expect(() =>
        createEmbeddingService({
          provider: 'gemini',
          apiKey: 'test-key',
        } as any),
      ).toThrow('Gemini embedding service not implemented');
    });

    it('should throw for ollama provider (not implemented)', () => {
      expect(() =>
        createEmbeddingService({
          provider: 'ollama',
          baseUrl: 'http://localhost:11434',
        } as any),
      ).toThrow('Ollama embedding service not implemented');
    });

    it('should throw for unknown provider', () => {
      expect(() =>
        createEmbeddingService({
          provider: 'unknown' as any,
          apiKey: 'test-key',
        }),
      ).toThrow('Unknown embedding provider: unknown');
    });
  });

  describe('createOpenAIEmbedding', () => {
    it('should create OpenAI service with default model', () => {
      const service = createOpenAIEmbedding({
        apiKey: 'test-api-key',
      });

      expect(service).toBeInstanceOf(OpenAIEmbeddingService);
    });

    it('should create OpenAI service with custom model', () => {
      const service = createOpenAIEmbedding({
        apiKey: 'test-api-key',
        model: 'text-embedding-3-large',
      });

      expect(service).toBeInstanceOf(OpenAIEmbeddingService);
    });

    it('should create OpenAI service with custom dimensions', () => {
      const service = createOpenAIEmbedding({
        apiKey: 'test-api-key',
        dimensions: 512,
      });

      expect(service).toBeInstanceOf(OpenAIEmbeddingService);
    });
  });
});

describe('chunkText Edge Cases', () => {
  it('should handle text with no separator', () => {
    const text = 'A'.repeat(100);
    const chunks = chunkText(text, { maxTokens: 10, separator: ' ' });
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.every((c) => c.length > 0)).toBe(true);
  });

  it('should handle overlap larger than chunk size gracefully', () => {
    const text = 'a'.repeat(200);
    const chunks = chunkText(text, { maxTokens: 10, overlap: 50 });
    // Should not infinite loop - overlap is capped
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.length).toBeLessThan(100); // Reasonable number of chunks
  });

  it('should trim whitespace from chunks', () => {
    const text = '  Hello   World  Test  ';
    const chunks = chunkText(text, { maxTokens: 2 });
    chunks.forEach((chunk) => {
      expect(chunk).toBe(chunk.trim());
    });
  });

  it('should handle empty text', () => {
    const chunks = chunkText('');
    expect(chunks).toEqual(['']);
  });
});
