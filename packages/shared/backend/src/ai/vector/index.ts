/**
 * Vector Store Module
 *
 * Provides abstract interface and implementations for vector databases.
 *
 * Development: pgvector (PostgreSQL extension)
 * Production: MongoDB Atlas Vector Search
 */

// Interface & Types
export type {
  VectorStoreConfig,
  IVectorStore,
  UpsertOptions,
  DeleteOptions,
  ExtendedSearchOptions,
  CreateIndexOptions,
  VectorStoreStats,
  VectorStoreFactory,
} from './vector-store.interface';

// Implementations
export { PgVectorStore } from './pgvector.store';
export { MongoDBAtlasVectorStore } from './mongodb-atlas.store';

// Factory
export {
  createVectorStore,
  createVectorStoreAuto,
  createPgVectorStore,
  createMongoAtlasVectorStore,
} from './vector-store.factory';
