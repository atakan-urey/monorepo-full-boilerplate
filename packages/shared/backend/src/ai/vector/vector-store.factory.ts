/**
 * Vector Store Factory
 *
 * Creates the appropriate vector store based on configuration.
 * Supports automatic environment detection for dev/prod switching.
 *
 * Development: pgvector (Docker)
 * Production: MongoDB Atlas Vector Search
 */

import type { VectorStoreConfig, IVectorStore } from './vector-store.interface';
import { PgVectorStore } from './pgvector.store';
import { MongoDBAtlasVectorStore } from './mongodb-atlas.store';

/**
 * Create a vector store instance based on configuration
 */
export function createVectorStore(config: VectorStoreConfig): IVectorStore {
  switch (config.type) {
    case 'pgvector':
      return new PgVectorStore(config);

    case 'mongodb-atlas':
      return new MongoDBAtlasVectorStore(config);

    case 'pinecone':
      throw new Error('Pinecone store not implemented. Add pinecone.store.ts if needed.');

    case 'weaviate':
      throw new Error('Weaviate store not implemented. Add weaviate.store.ts if needed.');

    default:
      throw new Error(`Unknown vector store type: ${(config as VectorStoreConfig).type}`);
  }
}

/**
 * Create a vector store with automatic environment detection
 *
 * Uses pgvector in development/test, MongoDB Atlas in production
 */
export function createVectorStoreAuto(options: {
  pgvector: NonNullable<VectorStoreConfig['pgvector']>;
  mongodbAtlas: NonNullable<VectorStoreConfig['mongodbAtlas']>;
}): IVectorStore {
  const isProduction = process.env['NODE_ENV'] === 'production';

  if (isProduction) {
    return createVectorStore({
      type: 'mongodb-atlas',
      mongodbAtlas: options.mongodbAtlas,
    });
  }

  return createVectorStore({
    type: 'pgvector',
    pgvector: options.pgvector,
  });
}

/**
 * Create pgvector store with sensible defaults
 */
export function createPgVectorStore(options: {
  connectionString: string;
  tableName?: string;
  dimensions?: number;
  distanceMetric?: 'cosine' | 'euclidean' | 'inner_product';
}): IVectorStore {
  return createVectorStore({
    type: 'pgvector',
    pgvector: {
      connectionString: options.connectionString,
      tableName: options.tableName ?? 'vectors',
      dimensions: options.dimensions ?? 1536, // OpenAI text-embedding-3-small
      distanceMetric: options.distanceMetric ?? 'cosine',
    },
  });
}

/**
 * Create MongoDB Atlas store with sensible defaults
 */
export function createMongoAtlasVectorStore(options: {
  connectionString: string;
  databaseName?: string;
  collectionName?: string;
  indexName?: string;
  dimensions?: number;
}): IVectorStore {
  return createVectorStore({
    type: 'mongodb-atlas',
    mongodbAtlas: {
      connectionString: options.connectionString,
      databaseName: options.databaseName ?? 'vectors',
      collectionName: options.collectionName ?? 'embeddings',
      indexName: options.indexName ?? 'vector_index',
      dimensions: options.dimensions ?? 1536, // OpenAI text-embedding-3-small
    },
  });
}
