/**
 * Vector Store Interface
 * Common interface for all vector databases (pgvector, MongoDB Atlas, Pinecone, etc.)
 *
 * Development: pgvector (Docker)
 * Production: MongoDB Atlas Vector Search
 */

import type { VectorRecord, VectorSearchOptions, VectorSearchResult } from '@boilerplate/types/ai';

// ============================================
// Configuration Types
// ============================================

export interface VectorStoreConfig {
  type: 'pgvector' | 'mongodb-atlas' | 'pinecone' | 'weaviate';

  pgvector?: {
    connectionString: string;
    tableName: string;
    dimensions: number;
    distanceMetric?: 'cosine' | 'euclidean' | 'inner_product';
  };

  mongodbAtlas?: {
    connectionString: string;
    databaseName: string;
    collectionName: string;
    indexName: string;
    dimensions: number;
  };

  pinecone?: {
    apiKey: string;
    environment: string;
    indexName: string;
    namespace?: string;
  };

  weaviate?: {
    host: string;
    apiKey?: string;
    scheme?: 'http' | 'https';
    className: string;
  };
}

// ============================================
// Upsert Options
// ============================================

export interface UpsertOptions {
  /** Namespace/partition for multi-tenant isolation */
  namespace?: string;

  /** Batch size for bulk operations */
  batchSize?: number;

  /** Whether to wait for indexing completion */
  waitForIndexing?: boolean;
}

// ============================================
// Delete Options
// ============================================

export interface DeleteOptions {
  /** Namespace/partition */
  namespace?: string;

  /** Delete by filter instead of ID */
  filter?: Record<string, unknown>;

  /** Delete all vectors in namespace */
  deleteAll?: boolean;
}

// ============================================
// Extended Search Options
// ============================================

export interface ExtendedSearchOptions extends VectorSearchOptions {
  /** Namespace/partition to search in */
  namespace?: string;

  /** Hybrid search: combine vector + keyword search */
  hybridSearch?: {
    enabled: boolean;
    query: string;
    weight?: number; // 0-1, how much to weight keyword vs vector
  };
}

// ============================================
// Vector Store Interface
// ============================================

export interface IVectorStore {
  /**
   * Connect to the vector store
   */
  connect(): Promise<void>;

  /**
   * Disconnect from the vector store
   */
  disconnect(): Promise<void>;

  /**
   * Check if connected
   */
  isConnected(): boolean;

  /**
   * Insert or update a single vector
   */
  upsert(
    id: string,
    embedding: number[],
    metadata?: Record<string, unknown>,
    content?: string,
    options?: UpsertOptions,
  ): Promise<void>;

  /**
   * Insert or update multiple vectors in batch
   */
  upsertBatch(records: VectorRecord[], options?: UpsertOptions): Promise<void>;

  /**
   * Search for similar vectors
   */
  search(embedding: number[], options?: ExtendedSearchOptions): Promise<VectorSearchResult[]>;

  /**
   * Get a vector by ID
   */
  get(id: string, namespace?: string): Promise<VectorRecord | null>;

  /**
   * Get multiple vectors by IDs
   */
  getBatch(ids: string[], namespace?: string): Promise<VectorRecord[]>;

  /**
   * Delete a vector by ID
   */
  delete(id: string, options?: DeleteOptions): Promise<void>;

  /**
   * Delete multiple vectors by IDs
   */
  deleteBatch(ids: string[], options?: DeleteOptions): Promise<void>;

  /**
   * Delete vectors by filter
   */
  deleteByFilter(filter: Record<string, unknown>, options?: DeleteOptions): Promise<number>;

  /**
   * Update metadata for a vector (without re-embedding)
   */
  updateMetadata(id: string, metadata: Record<string, unknown>, namespace?: string): Promise<void>;

  /**
   * Get total count of vectors
   */
  count(namespace?: string): Promise<number>;

  /**
   * List all namespaces
   */
  listNamespaces?(): Promise<string[]>;

  /**
   * Create index/collection if not exists
   */
  createIndex?(options?: CreateIndexOptions): Promise<void>;

  /**
   * Drop index/collection
   */
  dropIndex?(): Promise<void>;

  /**
   * Health check
   */
  healthCheck(): Promise<boolean>;

  /**
   * Get store statistics
   */
  getStats?(): Promise<VectorStoreStats>;
}

// ============================================
// Index Options
// ============================================

export interface CreateIndexOptions {
  /** Number of dimensions for vectors */
  dimensions: number;

  /** Distance metric for similarity */
  distanceMetric?: 'cosine' | 'euclidean' | 'inner_product';

  /** Index-specific options */
  indexOptions?: {
    /** pgvector: IVFFlat lists count */
    lists?: number;

    /** pgvector: HNSW m parameter */
    m?: number;

    /** pgvector: HNSW ef_construction */
    efConstruction?: number;

    /** MongoDB: numCandidates for search */
    numCandidates?: number;
  };
}

// ============================================
// Statistics
// ============================================

export interface VectorStoreStats {
  totalVectors: number;
  dimensions: number;
  namespaces?: string[];
  indexSize?: number;
  lastUpdated?: Date;
}

// ============================================
// Factory Type
// ============================================

export type VectorStoreFactory = (config: VectorStoreConfig) => IVectorStore;
