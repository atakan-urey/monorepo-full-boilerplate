/**
 * OpenAI Embedding Service Unit Tests
 *
 * Uses mocked fetch to test API interactions
 */

import { OpenAIEmbeddingService } from '../embeddings/openai-embedding.service';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('OpenAIEmbeddingService', () => {
  let service: OpenAIEmbeddingService;

  beforeEach(() => {
    jest.resetAllMocks();
    mockFetch.mockReset();
    service = new OpenAIEmbeddingService({
      provider: 'openai',
      apiKey: 'test-api-key',
      model: 'text-embedding-3-small',
      maxRetries: 1, // Use 1 retry to simplify tests
      timeout: 5000,
    });
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should use default values when not provided', () => {
      const defaultService = new OpenAIEmbeddingService({
        provider: 'openai',
        apiKey: 'test-key',
      });

      expect(defaultService.model).toBe('text-embedding-3-small');
      expect(defaultService.dimensions).toBe(1536);
    });

    it('should use custom dimensions for text-embedding-3 models', () => {
      const customService = new OpenAIEmbeddingService({
        provider: 'openai',
        apiKey: 'test-key',
        model: 'text-embedding-3-small',
        dimensions: 512,
      });

      expect(customService.dimensions).toBe(512);
    });

    it('should ignore custom dimensions for ada-002', () => {
      const adaService = new OpenAIEmbeddingService({
        provider: 'openai',
        apiKey: 'test-key',
        model: 'text-embedding-ada-002',
        dimensions: 512, // Should be ignored
      });

      expect(adaService.dimensions).toBe(1536);
    });

    it('should use default dimensions for unknown model', () => {
      const unknownService = new OpenAIEmbeddingService({
        provider: 'openai',
        apiKey: 'test-key',
        model: 'unknown-model' as any,
      });

      expect(unknownService.dimensions).toBe(1536);
    });
  });

  describe('embed', () => {
    it('should embed single text successfully', async () => {
      const mockEmbedding = Array(1536).fill(0.1);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: mockEmbedding, index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 5, total_tokens: 5 },
        }),
      });

      const result = await service.embed('Hello world');

      expect(result).toEqual(mockEmbedding);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/embeddings',
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer test-api-key',
          },
        }),
      );
    });

    it('should throw when API returns no embedding', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 0, total_tokens: 0 },
        }),
      });

      await expect(service.embed('Hello')).rejects.toThrow('No embedding returned from OpenAI API');
    });
  });

  describe('embedBatch', () => {
    it('should embed multiple texts', async () => {
      const mockEmbeddings = [Array(1536).fill(0.1), Array(1536).fill(0.2)];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [
            { object: 'embedding', embedding: mockEmbeddings[0], index: 0 },
            { object: 'embedding', embedding: mockEmbeddings[1], index: 1 },
          ],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 10, total_tokens: 10 },
        }),
      });

      const result = await service.embedBatch(['Hello', 'World']);

      expect(result.embeddings).toHaveLength(2);
      expect(result.model).toBe('text-embedding-3-small');
      expect(result.usage?.totalTokens).toBe(10);
      expect(result.processingTimeMs).toBeGreaterThanOrEqual(0);
    });

    it('should process large batches in chunks', async () => {
      const texts = Array(150).fill('test');
      const mockEmbedding = Array(1536).fill(0.1);

      // First batch (100 texts)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: Array(100)
            .fill(null)
            .map((_, i) => ({
              object: 'embedding',
              embedding: mockEmbedding,
              index: i,
            })),
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 100, total_tokens: 100 },
        }),
      });

      // Second batch (50 texts)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: Array(50)
            .fill(null)
            .map((_, i) => ({
              object: 'embedding',
              embedding: mockEmbedding,
              index: i,
            })),
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 50, total_tokens: 50 },
        }),
      });

      const result = await service.embedBatch(texts);

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result.embeddings).toHaveLength(150);
      expect(result.usage?.totalTokens).toBe(150);
    });

    it('should delay between batches when specified', async () => {
      jest.useFakeTimers();
      const texts = Array(150).fill('test');
      const mockEmbedding = Array(1536).fill(0.1);

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          object: 'list',
          data: Array(100)
            .fill(null)
            .map((_, i) => ({
              object: 'embedding',
              embedding: mockEmbedding,
              index: i,
            })),
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 100, total_tokens: 100 },
        }),
      });

      const promise = service.embedBatch(texts, { delayBetweenBatches: 100 });

      // Advance timers
      await jest.advanceTimersByTimeAsync(200);

      await promise;
      jest.useRealTimers();
    });

    it('should include dimensions for text-embedding-3 models', async () => {
      const service512 = new OpenAIEmbeddingService({
        provider: 'openai',
        apiKey: 'test-key',
        model: 'text-embedding-3-small',
        dimensions: 512,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: Array(512).fill(0.1), index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 5, total_tokens: 5 },
        }),
      });

      await service512.embedBatch(['test'], { dimensions: 512 });

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(callBody.dimensions).toBe(512);
    });
  });

  describe('embedQuery and embedDocuments', () => {
    it('should delegate embedQuery to embed', async () => {
      const mockEmbedding = Array(1536).fill(0.1);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: mockEmbedding, index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 5, total_tokens: 5 },
        }),
      });

      const result = await service.embedQuery('query text');
      expect(result).toEqual(mockEmbedding);
    });

    it('should delegate embedDocuments to embedBatch', async () => {
      const mockEmbeddings = [Array(1536).fill(0.1), Array(1536).fill(0.2)];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: mockEmbeddings.map((emb, i) => ({
            object: 'embedding',
            embedding: emb,
            index: i,
          })),
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 10, total_tokens: 10 },
        }),
      });

      const result = await service.embedDocuments(['doc1', 'doc2']);
      expect(result.embeddings).toHaveLength(2);
    });
  });

  describe('cosineSimilarity', () => {
    it('should calculate similarity correctly', () => {
      const a = [1, 0, 0];
      const b = [1, 0, 0];
      expect(service.cosineSimilarity(a, b)).toBeCloseTo(1);
    });
  });

  describe('healthCheck', () => {
    it('should return true when API is working', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: Array(1536).fill(0.1), index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 2, total_tokens: 2 },
        }),
      });

      const result = await service.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API fails with network error', async () => {
      // Create a service that will fail immediately
      const failService = new OpenAIEmbeddingService({
        provider: 'openai',
        apiKey: 'test-key',
        maxRetries: 1,
      });

      // Throw network error
      mockFetch.mockRejectedValue(new Error('Network error'));

      const result = await failService.healthCheck();
      expect(result).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should throw on 401 Unauthorized', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({
          error: {
            message: 'Invalid API key',
            type: 'invalid_request_error',
            code: 'invalid_api_key',
          },
        }),
      });

      await expect(service.embed('test')).rejects.toThrow('OpenAI API error: Invalid API key');
    });

    it('should throw on 400 bad request', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: async () => ({
          error: { message: 'Invalid input', type: 'invalid_request_error', code: 'bad_request' },
        }),
      });

      await expect(service.embed('test')).rejects.toThrow('OpenAI API error: Invalid input');
    });

    it('should handle missing error message', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        json: async () => ({ error: {} }),
      });

      await expect(service.embed('test')).rejects.toThrow('Forbidden');
    });
  });

  // Note: Retry tests with fake timers are complex and timing-sensitive.
  // The retry logic is covered by the integration tests when API key is available.
  // These unit tests focus on the non-retry scenarios.
});
