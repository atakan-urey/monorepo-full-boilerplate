/**
 * pgvector Vector Store Implementation
 *
 * PostgreSQL extension for vector similarity search.
 * Recommended for development/testing environments.
 *
 * Requires:
 * - PostgreSQL with pgvector extension
 * - Docker: pgvector/pgvector:pg16
 */

import { Pool, PoolClient } from 'pg';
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

export class PgVectorStore implements IVectorStore {
  private pool: Pool | null = null;
  private config: NonNullable<VectorStoreConfig['pgvector']>;
  private connected = false;

  constructor(config: VectorStoreConfig) {
    if (!config.pgvector) {
      throw new Error('pgvector configuration is required');
    }
    this.config = config.pgvector;
  }

  async connect(): Promise<void> {
    if (this.connected) return;

    this.pool = new Pool({
      connectionString: this.config.connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    // Test connection and ensure pgvector extension exists
    const client = await this.pool.connect();
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS vector');
      await this.ensureTable(client);
      this.connected = true;
    } finally {
      client.release();
    }
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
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

    const vectorStr = `[${embedding.join(',')}]`;

    await this.pool!.query(
      `
      INSERT INTO ${this.config.tableName} (id, embedding, metadata, content, updated_at)
      VALUES ($1, $2::vector, $3, $4, NOW())
      ON CONFLICT (id) DO UPDATE SET
        embedding = EXCLUDED.embedding,
        metadata = EXCLUDED.metadata,
        content = EXCLUDED.content,
        updated_at = NOW()
      `,
      [id, vectorStr, metadata ? JSON.stringify(metadata) : null, content],
    );
  }

  async upsertBatch(records: VectorRecord[], options?: UpsertOptions): Promise<void> {
    this.ensureConnected();

    const batchSize = options?.batchSize ?? 100;

    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);
      const client = await this.pool!.connect();

      try {
        await client.query('BEGIN');

        for (const record of batch) {
          const vectorStr = `[${record.embedding.join(',')}]`;
          await client.query(
            `
            INSERT INTO ${this.config.tableName} (id, embedding, metadata, content, updated_at)
            VALUES ($1, $2::vector, $3, $4, NOW())
            ON CONFLICT (id) DO UPDATE SET
              embedding = EXCLUDED.embedding,
              metadata = EXCLUDED.metadata,
              content = EXCLUDED.content,
              updated_at = NOW()
            `,
            [
              record.id,
              vectorStr,
              record.metadata ? JSON.stringify(record.metadata) : null,
              record.content,
            ],
          );
        }

        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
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

    const vectorStr = `[${embedding.join(',')}]`;
    const distanceOp = this.getDistanceOperator();

    // Build WHERE clause for filters
    let whereClause = '';
    const params: unknown[] = [vectorStr, topK];

    if (options?.filter) {
      const filterConditions = this.buildFilterConditions(options.filter, params);
      if (filterConditions) {
        whereClause = `WHERE ${filterConditions}`;
      }
    }

    const query = `
      SELECT
        id,
        ${includeMetadata ? 'metadata,' : ''}
        content,
        1 - (embedding ${distanceOp} $1::vector) as similarity
      FROM ${this.config.tableName}
      ${whereClause}
      ORDER BY embedding ${distanceOp} $1::vector
      LIMIT $2
    `;

    const result = await this.pool!.query(query, params);

    return result.rows
      .filter((row) => row.similarity >= minSimilarity)
      .map((row) => {
        const result: VectorSearchResult = {
          id: row.id,
          similarity: parseFloat(row.similarity),
        };
        if (row.metadata) {
          result.metadata = JSON.parse(row.metadata);
        }
        if (row.content) {
          result.content = row.content;
        }
        return result;
      });
  }

  async get(id: string, _namespace?: string): Promise<VectorRecord | null> {
    this.ensureConnected();

    const result = await this.pool!.query(
      `SELECT id, embedding, metadata, content FROM ${this.config.tableName} WHERE id = $1`,
      [id],
    );

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    const record: VectorRecord = {
      id: row.id,
      embedding: this.parseVector(row.embedding),
    };
    if (row.metadata) {
      record.metadata = JSON.parse(row.metadata);
    }
    if (row.content) {
      record.content = row.content;
    }
    return record;
  }

  async getBatch(ids: string[], _namespace?: string): Promise<VectorRecord[]> {
    this.ensureConnected();

    if (ids.length === 0) return [];

    const placeholders = ids.map((_, i) => `$${i + 1}`).join(',');
    const result = await this.pool!.query(
      `SELECT id, embedding, metadata, content FROM ${this.config.tableName} WHERE id IN (${placeholders})`,
      ids,
    );

    return result.rows.map((row) => {
      const record: VectorRecord = {
        id: row.id,
        embedding: this.parseVector(row.embedding),
      };
      if (row.metadata) {
        record.metadata = JSON.parse(row.metadata);
      }
      if (row.content) {
        record.content = row.content;
      }
      return record;
    });
  }

  async delete(id: string, _options?: DeleteOptions): Promise<void> {
    this.ensureConnected();

    await this.pool!.query(`DELETE FROM ${this.config.tableName} WHERE id = $1`, [id]);
  }

  async deleteBatch(ids: string[], _options?: DeleteOptions): Promise<void> {
    this.ensureConnected();

    if (ids.length === 0) return;

    const placeholders = ids.map((_, i) => `$${i + 1}`).join(',');
    await this.pool!.query(
      `DELETE FROM ${this.config.tableName} WHERE id IN (${placeholders})`,
      ids,
    );
  }

  async deleteByFilter(filter: Record<string, unknown>, _options?: DeleteOptions): Promise<number> {
    this.ensureConnected();

    const params: unknown[] = [];
    const conditions = this.buildFilterConditions(filter, params);

    if (!conditions) {
      throw new Error('Filter cannot be empty for deleteByFilter');
    }

    const result = await this.pool!.query(
      `DELETE FROM ${this.config.tableName} WHERE ${conditions}`,
      params,
    );

    return result.rowCount ?? 0;
  }

  async updateMetadata(
    id: string,
    metadata: Record<string, unknown>,
    _namespace?: string,
  ): Promise<void> {
    this.ensureConnected();

    await this.pool!.query(
      `UPDATE ${this.config.tableName} SET metadata = $1, updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(metadata), id],
    );
  }

  async count(_namespace?: string): Promise<number> {
    this.ensureConnected();

    const result = await this.pool!.query(`SELECT COUNT(*) as count FROM ${this.config.tableName}`);

    return parseInt(result.rows[0].count, 10);
  }

  async createIndex(options?: CreateIndexOptions): Promise<void> {
    this.ensureConnected();

    const distanceMetric = options?.distanceMetric ?? this.config.distanceMetric ?? 'cosine';

    // Determine index type based on options
    const indexOptions = options?.indexOptions;
    const useHNSW = indexOptions?.m !== undefined || indexOptions?.efConstruction !== undefined;

    const client = await this.pool!.connect();
    try {
      // Drop existing index if any
      await client.query(`DROP INDEX IF EXISTS ${this.config.tableName}_embedding_idx`);

      if (useHNSW) {
        // HNSW index (better quality, slower build)
        const m = indexOptions?.m ?? 16;
        const efConstruction = indexOptions?.efConstruction ?? 64;
        const opClass = this.getIndexOperatorClass(distanceMetric);

        await client.query(`
          CREATE INDEX ${this.config.tableName}_embedding_idx
          ON ${this.config.tableName}
          USING hnsw (embedding ${opClass})
          WITH (m = ${m}, ef_construction = ${efConstruction})
        `);
      } else {
        // IVFFlat index (faster build, good quality)
        const lists = indexOptions?.lists ?? Math.max(1, Math.floor(Math.sqrt(await this.count())));
        const opClass = this.getIndexOperatorClass(distanceMetric);

        await client.query(`
          CREATE INDEX ${this.config.tableName}_embedding_idx
          ON ${this.config.tableName}
          USING ivfflat (embedding ${opClass})
          WITH (lists = ${lists})
        `);
      }
    } finally {
      client.release();
    }
  }

  async dropIndex(): Promise<void> {
    this.ensureConnected();

    await this.pool!.query(`DROP TABLE IF EXISTS ${this.config.tableName} CASCADE`);
  }

  async healthCheck(): Promise<boolean> {
    if (!this.pool) return false;

    try {
      const result = await this.pool.query('SELECT 1');
      return result.rows.length > 0;
    } catch {
      return false;
    }
  }

  async getStats(): Promise<VectorStoreStats> {
    this.ensureConnected();

    const countResult = await this.pool!.query(
      `SELECT COUNT(*) as count FROM ${this.config.tableName}`,
    );

    const lastUpdatedResult = await this.pool!.query(
      `SELECT MAX(updated_at) as last_updated FROM ${this.config.tableName}`,
    );

    return {
      totalVectors: parseInt(countResult.rows[0].count, 10),
      dimensions: this.config.dimensions,
      lastUpdated: lastUpdatedResult.rows[0].last_updated,
    };
  }

  // ============================================
  // Private Methods
  // ============================================

  private ensureConnected(): void {
    if (!this.connected || !this.pool) {
      throw new Error('Not connected to pgvector. Call connect() first.');
    }
  }

  private async ensureTable(client: PoolClient): Promise<void> {
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${this.config.tableName} (
        id TEXT PRIMARY KEY,
        embedding vector(${this.config.dimensions}),
        metadata JSONB,
        content TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create basic index on metadata for filtering
    await client.query(`
      CREATE INDEX IF NOT EXISTS ${this.config.tableName}_metadata_idx
      ON ${this.config.tableName}
      USING gin (metadata jsonb_path_ops)
    `);
  }

  private getDistanceOperator(): string {
    switch (this.config.distanceMetric) {
      case 'euclidean':
        return '<->';
      case 'inner_product':
        return '<#>';
      case 'cosine':
      default:
        return '<=>';
    }
  }

  private getIndexOperatorClass(metric: string): string {
    switch (metric) {
      case 'euclidean':
        return 'vector_l2_ops';
      case 'inner_product':
        return 'vector_ip_ops';
      case 'cosine':
      default:
        return 'vector_cosine_ops';
    }
  }

  private parseVector(vectorStr: string): number[] {
    // pgvector returns vectors as "[x,y,z]" string
    return vectorStr
      .replace('[', '')
      .replace(']', '')
      .split(',')
      .map((v) => parseFloat(v.trim()));
  }

  private buildFilterConditions(filter: Record<string, unknown>, params: unknown[]): string | null {
    const conditions: string[] = [];

    for (const [key, value] of Object.entries(filter)) {
      const paramIndex = params.length + 1;

      if (typeof value === 'object' && value !== null) {
        // Handle operators: $eq, $ne, $gt, $gte, $lt, $lte, $in
        for (const [op, opValue] of Object.entries(value as Record<string, unknown>)) {
          switch (op) {
            case '$eq':
              conditions.push(`metadata->>'${key}' = $${paramIndex}`);
              params.push(String(opValue));
              break;
            case '$ne':
              conditions.push(`metadata->>'${key}' != $${paramIndex}`);
              params.push(String(opValue));
              break;
            case '$gt':
              conditions.push(`(metadata->>'${key}')::numeric > $${paramIndex}`);
              params.push(opValue);
              break;
            case '$gte':
              conditions.push(`(metadata->>'${key}')::numeric >= $${paramIndex}`);
              params.push(opValue);
              break;
            case '$lt':
              conditions.push(`(metadata->>'${key}')::numeric < $${paramIndex}`);
              params.push(opValue);
              break;
            case '$lte':
              conditions.push(`(metadata->>'${key}')::numeric <= $${paramIndex}`);
              params.push(opValue);
              break;
            case '$in':
              if (Array.isArray(opValue)) {
                const placeholders = opValue.map((_, i) => `$${paramIndex + i}`).join(',');
                conditions.push(`metadata->>'${key}' IN (${placeholders})`);
                params.push(...opValue.map(String));
              }
              break;
          }
        }
      } else {
        // Simple equality
        conditions.push(`metadata->>'${key}' = $${paramIndex}`);
        params.push(String(value));
      }
    }

    return conditions.length > 0 ? conditions.join(' AND ') : null;
  }
}
