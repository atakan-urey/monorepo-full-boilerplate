/**
 * Unit tests for Vector Store Factory
 *
 * Tests factory functions and configuration handling.
 * Does NOT test actual database operations (requires integration tests).
 */

import {
  createVectorStore,
  createVectorStoreAuto,
  createPgVectorStore,
  createMongoAtlasVectorStore,
} from '../vector/vector-store.factory';
import { PgVectorStore } from '../vector/pgvector.store';
import { MongoDBAtlasVectorStore } from '../vector/mongodb-atlas.store';

describe('Vector Store Factory', () => {
  describe('createVectorStore', () => {
    it('should create PgVectorStore for pgvector type', () => {
      const store = createVectorStore({
        type: 'pgvector',
        pgvector: {
          connectionString: 'postgresql://localhost:5432/test',
          tableName: 'vectors',
          dimensions: 1536,
          distanceMetric: 'cosine',
        },
      });

      expect(store).toBeInstanceOf(PgVectorStore);
    });

    it('should create MongoDBAtlasVectorStore for mongodb-atlas type', () => {
      const store = createVectorStore({
        type: 'mongodb-atlas',
        mongodbAtlas: {
          connectionString: 'mongodb://localhost:27017',
          databaseName: 'test',
          collectionName: 'vectors',
          indexName: 'vector_index',
          dimensions: 1536,
        },
      });

      expect(store).toBeInstanceOf(MongoDBAtlasVectorStore);
    });

    it('should throw error for pinecone type (not implemented)', () => {
      expect(() => {
        createVectorStore({
          type: 'pinecone',
        } as any);
      }).toThrow('Pinecone store not implemented');
    });

    it('should throw error for weaviate type (not implemented)', () => {
      expect(() => {
        createVectorStore({
          type: 'weaviate',
        } as any);
      }).toThrow('Weaviate store not implemented');
    });

    it('should throw error for unknown type', () => {
      expect(() => {
        createVectorStore({
          type: 'unknown-store' as any,
        });
      }).toThrow('Unknown vector store type');
    });
  });

  describe('createVectorStoreAuto', () => {
    const originalEnv = process.env['NODE_ENV'];

    afterEach(() => {
      // Restore original NODE_ENV
      if (originalEnv === undefined) {
        delete process.env['NODE_ENV'];
      } else {
        process.env['NODE_ENV'] = originalEnv;
      }
    });

    it('should create PgVectorStore in development', () => {
      process.env['NODE_ENV'] = 'development';

      const store = createVectorStoreAuto({
        pgvector: {
          connectionString: 'postgresql://localhost:5432/test',
          tableName: 'vectors',
          dimensions: 1536,
          distanceMetric: 'cosine',
        },
        mongodbAtlas: {
          connectionString: 'mongodb://localhost:27017',
          databaseName: 'test',
          collectionName: 'vectors',
          indexName: 'vector_index',
          dimensions: 1536,
        },
      });

      expect(store).toBeInstanceOf(PgVectorStore);
    });

    it('should create PgVectorStore in test environment', () => {
      process.env['NODE_ENV'] = 'test';

      const store = createVectorStoreAuto({
        pgvector: {
          connectionString: 'postgresql://localhost:5432/test',
          tableName: 'vectors',
          dimensions: 1536,
          distanceMetric: 'cosine',
        },
        mongodbAtlas: {
          connectionString: 'mongodb://localhost:27017',
          databaseName: 'test',
          collectionName: 'vectors',
          indexName: 'vector_index',
          dimensions: 1536,
        },
      });

      expect(store).toBeInstanceOf(PgVectorStore);
    });

    it('should create MongoDBAtlasVectorStore in production', () => {
      process.env['NODE_ENV'] = 'production';

      const store = createVectorStoreAuto({
        pgvector: {
          connectionString: 'postgresql://localhost:5432/test',
          tableName: 'vectors',
          dimensions: 1536,
          distanceMetric: 'cosine',
        },
        mongodbAtlas: {
          connectionString: 'mongodb://localhost:27017',
          databaseName: 'test',
          collectionName: 'vectors',
          indexName: 'vector_index',
          dimensions: 1536,
        },
      });

      expect(store).toBeInstanceOf(MongoDBAtlasVectorStore);
    });
  });

  describe('createPgVectorStore', () => {
    it('should create PgVectorStore with provided options', () => {
      const store = createPgVectorStore({
        connectionString: 'postgresql://localhost:5432/test',
        tableName: 'custom_vectors',
        dimensions: 768,
        distanceMetric: 'euclidean',
      });

      expect(store).toBeInstanceOf(PgVectorStore);
    });

    it('should use default values when not provided', () => {
      const store = createPgVectorStore({
        connectionString: 'postgresql://localhost:5432/test',
      });

      expect(store).toBeInstanceOf(PgVectorStore);
      // The defaults are applied internally, we just verify it creates successfully
    });
  });

  describe('createMongoAtlasVectorStore', () => {
    it('should create MongoDBAtlasVectorStore with provided options', () => {
      const store = createMongoAtlasVectorStore({
        connectionString: 'mongodb://localhost:27017',
        databaseName: 'custom_db',
        collectionName: 'custom_vectors',
        indexName: 'custom_index',
        dimensions: 768,
      });

      expect(store).toBeInstanceOf(MongoDBAtlasVectorStore);
    });

    it('should use default values when not provided', () => {
      const store = createMongoAtlasVectorStore({
        connectionString: 'mongodb://localhost:27017',
      });

      expect(store).toBeInstanceOf(MongoDBAtlasVectorStore);
      // The defaults are applied internally, we just verify it creates successfully
    });
  });
});
