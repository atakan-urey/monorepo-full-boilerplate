/**
 * MongoDB Atlas Vector Search Implementation
 *
 * Cloud-native vector search for production environments.
 * IMPORTANT: Only works with MongoDB Atlas (cloud), NOT self-hosted MongoDB.
 *
 * Requires:
 * - MongoDB Atlas M10+ cluster
 * - Atlas Search index configured for vector search
 */

import { MongoClient, Collection, Document } from 'mongodb';
import type { VectorRecord, VectorSearchResult } from '@boilerplate/types/ai';
import type {
  IVectorStore,
  VectorStoreConfig,
  UpsertOptions,
  DeleteOptions,
  ExtendedSearchOptions,
  CreateIndexOptions,
  VectorStoreStats,
} from './vector-store.interface';

interface VectorDocument extends Document {
  _id: string;
  embedding: number[];
  metadata?: Record<string, unknown>;
  content?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class MongoDBAtlasVectorStore implements IVectorStore {
  private client: MongoClient | null = null;
  private collection: Collection<VectorDocument> | null = null;
  private config: NonNullable<VectorStoreConfig['mongodbAtlas']>;
  private connected = false;

  constructor(config: VectorStoreConfig) {
    if (!config.mongodbAtlas) {
      throw new Error('MongoDB Atlas configuration is required');
    }
    this.config = config.mongodbAtlas;
  }

  async connect(): Promise<void> {
    if (this.connected) return;

    this.client = new MongoClient(this.config.connectionString, {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });

    await this.client.connect();

    const db = this.client.db(this.config.databaseName);
    this.collection = db.collection<VectorDocument>(this.config.collectionName);

    this.connected = true;
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.collection = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async upsert(
    id: string,
    embedding: number[],
    metadata?: Record<string, unknown>,
    content?: string,
    _options?: UpsertOptions,
  ): Promise<void> {
    this.ensureConnected();

    const now = new Date();
    const setFields: Record<string, unknown> = {
      embedding,
      updatedAt: now,
    };
    if (metadata !== undefined) {
      setFields['metadata'] = metadata;
    }
    if (content !== undefined) {
      setFields['content'] = content;
    }

    await this.collection!.updateOne(
      { _id: id },
      {
        $set: setFields,
        $setOnInsert: {
          createdAt: now,
        },
      } as Document,
      { upsert: true },
    );
  }

  async upsertBatch(records: VectorRecord[], options?: UpsertOptions): Promise<void> {
    this.ensureConnected();

    const batchSize = options?.batchSize ?? 100;
    const now = new Date();

    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);

      const operations = batch.map((record) => {
        const setFields: Record<string, unknown> = {
          embedding: record.embedding,
          updatedAt: now,
        };
        if (record.metadata !== undefined) {
          setFields['metadata'] = record.metadata;
        }
        if (record.content !== undefined) {
          setFields['content'] = record.content;
        }
        return {
          updateOne: {
            filter: { _id: record.id },
            update: {
              $set: setFields,
              $setOnInsert: {
                createdAt: now,
              },
            },
            upsert: true,
          },
        };
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await this.collection!.bulkWrite(operations as any, { ordered: false });
    }
  }

  async search(
    embedding: number[],
    options?: ExtendedSearchOptions,
  ): Promise<VectorSearchResult[]> {
    this.ensureConnected();

    const topK = options?.topK ?? 10;
    const minSimilarity = options?.minSimilarity ?? 0;
    const includeMetadata = options?.includeMetadata ?? true;
    const numCandidates = Math.max(topK * 10, 100); // MongoDB recommends 10-20x topK

    // Build $vectorSearch stage
    const vectorSearchConfig: Record<string, unknown> = {
      index: this.config.indexName,
      path: 'embedding',
      queryVector: embedding,
      numCandidates,
      limit: topK,
    };

    // Add filter if provided
    if (options?.filter) {
      vectorSearchConfig['filter'] = this.buildFilter(options.filter);
    }

    const vectorSearchStage = { $vectorSearch: vectorSearchConfig };

    // Build aggregation pipeline
    const pipeline: Document[] = [
      vectorSearchStage,
      {
        $project: {
          _id: 1,
          content: 1,
          ...(includeMetadata && { metadata: 1 }),
          similarity: { $meta: 'vectorSearchScore' },
        },
      },
    ];

    // Add similarity filter
    if (minSimilarity > 0) {
      pipeline.push({
        $match: {
          similarity: { $gte: minSimilarity },
        },
      });
    }

    const results = await this.collection!.aggregate(pipeline).toArray();

    return results.map((doc) => {
      const result: VectorSearchResult = {
        id: String(doc['_id']),
        similarity: Number(doc['similarity']),
      };
      if (doc['metadata']) {
        result.metadata = doc['metadata'] as Record<string, unknown>;
      }
      if (doc['content']) {
        result.content = String(doc['content']);
      }
      return result;
    });
  }

  async get(id: string, _namespace?: string): Promise<VectorRecord | null> {
    this.ensureConnected();

    const doc = await this.collection!.findOne({ _id: id });

    if (!doc) return null;

    const record: VectorRecord = {
      id: doc._id,
      embedding: doc.embedding,
    };
    if (doc.metadata) {
      record.metadata = doc.metadata;
    }
    if (doc.content) {
      record.content = doc.content;
    }
    return record;
  }

  async getBatch(ids: string[], _namespace?: string): Promise<VectorRecord[]> {
    this.ensureConnected();

    if (ids.length === 0) return [];

    const docs = await this.collection!.find({ _id: { $in: ids } }).toArray();

    return docs.map((doc) => {
      const record: VectorRecord = {
        id: doc._id,
        embedding: doc.embedding,
      };
      if (doc.metadata) {
        record.metadata = doc.metadata;
      }
      if (doc.content) {
        record.content = doc.content;
      }
      return record;
    });
  }

  async delete(id: string, _options?: DeleteOptions): Promise<void> {
    this.ensureConnected();

    await this.collection!.deleteOne({ _id: id });
  }

  async deleteBatch(ids: string[], _options?: DeleteOptions): Promise<void> {
    this.ensureConnected();

    if (ids.length === 0) return;

    await this.collection!.deleteMany({ _id: { $in: ids } });
  }

  async deleteByFilter(filter: Record<string, unknown>, _options?: DeleteOptions): Promise<number> {
    this.ensureConnected();

    const mongoFilter = this.buildFilter(filter);
    const result = await this.collection!.deleteMany(mongoFilter);

    return result.deletedCount;
  }

  async updateMetadata(
    id: string,
    metadata: Record<string, unknown>,
    _namespace?: string,
  ): Promise<void> {
    this.ensureConnected();

    await this.collection!.updateOne(
      { _id: id },
      {
        $set: {
          metadata,
          updatedAt: new Date(),
        },
      },
    );
  }

  async count(_namespace?: string): Promise<number> {
    this.ensureConnected();

    return await this.collection!.countDocuments();
  }

  async createIndex(options?: CreateIndexOptions): Promise<void> {
    this.ensureConnected();

    const dimensions = options?.dimensions ?? this.config.dimensions;

    // Note: Atlas Search indexes must be created via Atlas UI or Atlas Admin API
    // This method provides the index definition that needs to be applied
    const indexDefinition = {
      name: this.config.indexName,
      definition: {
        mappings: {
          dynamic: true,
          fields: {
            embedding: {
              type: 'knnVector',
              dimensions,
              similarity: this.getSimilarityMetric(options?.distanceMetric),
            },
          },
        },
      },
    };

    console.log(
      'Atlas Vector Search index definition (apply via Atlas UI or Admin API):',
      JSON.stringify(indexDefinition, null, 2),
    );

    // Create supporting indexes
    await this.collection!.createIndex({ createdAt: 1 });
    await this.collection!.createIndex({ updatedAt: 1 });
    await this.collection!.createIndex({ 'metadata.type': 1 });
  }

  async dropIndex(): Promise<void> {
    this.ensureConnected();

    // Drop the collection (Atlas Search index will be dropped automatically)
    await this.collection!.drop().catch(() => {
      // Collection might not exist
    });
  }

  async healthCheck(): Promise<boolean> {
    if (!this.client) return false;

    try {
      await this.client.db('admin').command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async getStats(): Promise<VectorStoreStats> {
    this.ensureConnected();

    const count = await this.collection!.countDocuments();

    const lastDoc = await this.collection!.findOne(
      {},
      { sort: { updatedAt: -1 }, projection: { updatedAt: 1 } },
    );

    const stats = await this.collection!.aggregate([
      {
        $collStats: {
          storageStats: {},
        },
      },
    ]).toArray();

    const result: VectorStoreStats = {
      totalVectors: count,
      dimensions: this.config.dimensions,
    };

    if (stats[0]) {
      const storageStats = stats[0]['storageStats'] as Record<string, unknown> | undefined;
      if (storageStats?.['totalIndexSize']) {
        result.indexSize = Number(storageStats['totalIndexSize']);
      }
    }

    if (lastDoc?.updatedAt) {
      result.lastUpdated = lastDoc.updatedAt;
    }

    return result;
  }

  // ============================================
  // Private Methods
  // ============================================

  private ensureConnected(): void {
    if (!this.connected || !this.collection) {
      throw new Error('Not connected to MongoDB Atlas. Call connect() first.');
    }
  }

  private getSimilarityMetric(distanceMetric?: 'cosine' | 'euclidean' | 'inner_product'): string {
    switch (distanceMetric) {
      case 'euclidean':
        return 'euclidean';
      case 'inner_product':
        return 'dotProduct';
      case 'cosine':
      default:
        return 'cosine';
    }
  }

  private buildFilter(filter: Record<string, unknown>): Document {
    const mongoFilter: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(filter)) {
      const fieldPath = key.startsWith('metadata.') ? key : `metadata.${key}`;

      if (typeof value === 'object' && value !== null) {
        // Handle operators
        const operators: Record<string, unknown> = {};
        for (const [op, opValue] of Object.entries(value as Record<string, unknown>)) {
          switch (op) {
            case '$eq':
              operators['$eq'] = opValue;
              break;
            case '$ne':
              operators['$ne'] = opValue;
              break;
            case '$gt':
              operators['$gt'] = opValue;
              break;
            case '$gte':
              operators['$gte'] = opValue;
              break;
            case '$lt':
              operators['$lt'] = opValue;
              break;
            case '$lte':
              operators['$lte'] = opValue;
              break;
            case '$in':
              operators['$in'] = opValue;
              break;
            case '$nin':
              operators['$nin'] = opValue;
              break;
          }
        }
        mongoFilter[fieldPath] = operators;
      } else {
        mongoFilter[fieldPath] = value;
      }
    }

    return mongoFilter;
  }
}
