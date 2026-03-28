import { Metrics, getMetrics } from '../metrics';
import type { Counter, Gauge, Histogram } from 'prom-client';

export interface DatabaseMetricsConfig {
  metrics?: Metrics;
  dbType?: 'postgres' | 'mongodb' | 'mysql';
}

/**
 * Database metrics for monitoring connection pools and query performance
 */
export class DatabaseMetrics {
  private metrics: Metrics;

  // Connection pool metrics
  private poolActiveConnections: Gauge;
  private poolIdleConnections: Gauge;
  private poolMaxConnections: Gauge;
  private poolWaitingRequests: Gauge;

  // Query metrics
  private queryDuration: Histogram;
  private queryTotal: Counter;
  private queryErrors: Counter;

  // MongoDB specific
  private mongoOperationsTotal: Counter;

  constructor(config: DatabaseMetricsConfig = {}) {
    this.metrics = config.metrics || getMetrics();

    // Connection pool metrics (TypeORM/PostgreSQL/MySQL)
    this.poolActiveConnections = this.metrics.createGauge(
      'database_pool_active_connections',
      'Number of active database connections in the pool',
      ['database'],
    );

    this.poolIdleConnections = this.metrics.createGauge(
      'database_pool_idle_connections',
      'Number of idle database connections in the pool',
      ['database'],
    );

    this.poolMaxConnections = this.metrics.createGauge(
      'database_pool_max_connections',
      'Maximum number of connections allowed in the pool',
      ['database'],
    );

    this.poolWaitingRequests = this.metrics.createGauge(
      'database_pool_waiting_requests',
      'Number of requests waiting for a connection',
      ['database'],
    );

    // Query performance metrics
    this.queryDuration = this.metrics.createHistogram(
      'database_query_duration_seconds',
      'Duration of database queries in seconds',
      ['operation', 'table', 'database'],
      [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5],
    );

    this.queryTotal = this.metrics.createCounter(
      'database_queries_total',
      'Total number of database queries',
      ['operation', 'table', 'database', 'status'],
    );

    this.queryErrors = this.metrics.createCounter(
      'database_query_errors_total',
      'Total number of database query errors',
      ['operation', 'table', 'database', 'error_type'],
    );

    // MongoDB specific metrics
    this.mongoOperationsTotal = this.metrics.createCounter(
      'mongodb_operations_total',
      'Total number of MongoDB operations',
      ['operation', 'collection', 'database'],
    );
  }

  // ============ Connection Pool Methods ============

  /**
   * Update connection pool stats
   */
  updatePoolStats(stats: {
    database: string;
    active: number;
    idle: number;
    max: number;
    waiting?: number;
  }): void {
    const { database, active, idle, max, waiting = 0 } = stats;

    this.poolActiveConnections.set({ database }, active);
    this.poolIdleConnections.set({ database }, idle);
    this.poolMaxConnections.set({ database }, max);
    this.poolWaitingRequests.set({ database }, waiting);
  }

  /**
   * Get connection pool utilization ratio
   */
  getPoolUtilization(_database: string): number {
    // This is a helper - actual values come from updatePoolStats
    return 0;
  }

  // ============ Query Metrics Methods ============

  /**
   * Start timing a query - returns a function to call when query completes
   */
  startQueryTimer(operation: string, table: string, database: string = 'default'): () => void {
    const end = this.queryDuration.startTimer({ operation, table, database });
    return end;
  }

  /**
   * Record a completed query
   */
  recordQuery(
    operation: string,
    table: string,
    database: string = 'default',
    status: 'success' | 'error' = 'success',
  ): void {
    this.queryTotal.inc({ operation, table, database, status });
  }

  /**
   * Record a query error
   */
  recordQueryError(
    operation: string,
    table: string,
    errorType: string,
    database: string = 'default',
  ): void {
    this.queryErrors.inc({ operation, table, database, error_type: errorType });
  }

  /**
   * Observe query duration directly
   */
  observeQueryDuration(
    operation: string,
    table: string,
    durationSeconds: number,
    database: string = 'default',
  ): void {
    this.queryDuration.observe({ operation, table, database }, durationSeconds);
  }

  // ============ MongoDB Specific Methods ============

  /**
   * Record a MongoDB operation
   */
  recordMongoOperation(operation: string, collection: string, database: string = 'default'): void {
    this.mongoOperationsTotal.inc({ operation, collection, database });
  }

  // ============ Convenience Wrappers ============

  /**
   * Wrap an async database operation with metrics
   */
  async withMetrics<T>(
    operation: string,
    table: string,
    fn: () => Promise<T>,
    database: string = 'default',
  ): Promise<T> {
    const endTimer = this.startQueryTimer(operation, table, database);

    try {
      const result = await fn();
      this.recordQuery(operation, table, database, 'success');
      return result;
    } catch (error) {
      this.recordQuery(operation, table, database, 'error');
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      this.recordQueryError(operation, table, errorType, database);
      throw error;
    } finally {
      endTimer();
    }
  }
}

let defaultDatabaseMetrics: DatabaseMetrics | null = null;

/**
 * Initialize database metrics
 */
export const initializeDatabaseMetrics = (config?: DatabaseMetricsConfig): DatabaseMetrics => {
  defaultDatabaseMetrics = new DatabaseMetrics(config);
  return defaultDatabaseMetrics;
};

/**
 * Get database metrics instance
 */
export const getDatabaseMetrics = (): DatabaseMetrics => {
  if (!defaultDatabaseMetrics) {
    throw new Error('DatabaseMetrics not initialized. Call initializeDatabaseMetrics() first.');
  }
  return defaultDatabaseMetrics;
};

// ============ TypeORM Integration Helper ============

/**
 * Create a TypeORM subscriber that automatically tracks query metrics
 *
 * Usage:
 * ```typescript
 * import { DataSource } from 'typeorm';
 * import { createTypeORMMetricsSubscriber } from '@boilerplate/shared-backend';
 *
 * const dataSource = new DataSource({
 *   // ... config
 *   subscribers: [createTypeORMMetricsSubscriber()],
 * });
 * ```
 */
export interface TypeORMQueryEvent {
  query: string;
  parameters?: unknown[];
  duration?: number;
  error?: Error;
}

export const createTypeORMQueryLogger = (dbMetrics?: DatabaseMetrics) => {
  const metrics = dbMetrics || getDatabaseMetrics();

  return {
    logQuery(query: string, _parameters?: unknown[]): void {
      // Extract operation and table from query
      const { operation, table } = parseQuery(query);
      metrics.recordQuery(operation, table, 'default', 'success');
    },

    logQueryError(error: string | Error, query: string): void {
      const { operation, table } = parseQuery(query);
      const errorType = typeof error === 'string' ? 'QueryError' : error.name;
      metrics.recordQueryError(operation, table, errorType);
    },

    logQuerySlow(time: number, query: string): void {
      const { operation, table } = parseQuery(query);
      metrics.observeQueryDuration(operation, table, time / 1000); // Convert ms to seconds
    },
  };
};

/**
 * Parse SQL query to extract operation and table name
 */
function parseQuery(query: string): { operation: string; table: string } {
  const normalizedQuery = query.trim().toUpperCase();

  let operation = 'UNKNOWN';
  let table = 'unknown';

  if (normalizedQuery.startsWith('SELECT')) {
    operation = 'SELECT';
    const fromMatch = normalizedQuery.match(/FROM\s+["`]?(\w+)["`]?/);
    if (fromMatch?.[1]) table = fromMatch[1].toLowerCase();
  } else if (normalizedQuery.startsWith('INSERT')) {
    operation = 'INSERT';
    const intoMatch = normalizedQuery.match(/INTO\s+["`]?(\w+)["`]?/);
    if (intoMatch?.[1]) table = intoMatch[1].toLowerCase();
  } else if (normalizedQuery.startsWith('UPDATE')) {
    operation = 'UPDATE';
    const updateMatch = normalizedQuery.match(/UPDATE\s+["`]?(\w+)["`]?/);
    if (updateMatch?.[1]) table = updateMatch[1].toLowerCase();
  } else if (normalizedQuery.startsWith('DELETE')) {
    operation = 'DELETE';
    const deleteMatch = normalizedQuery.match(/FROM\s+["`]?(\w+)["`]?/);
    if (deleteMatch?.[1]) table = deleteMatch[1].toLowerCase();
  }

  return { operation, table };
}

// ============ Mongoose Integration Helper ============

/**
 * Create Mongoose plugin that tracks operation metrics
 *
 * Usage:
 * ```typescript
 * import mongoose from 'mongoose';
 * import { createMongooseMetricsPlugin } from '@boilerplate/shared-backend';
 *
 * mongoose.plugin(createMongooseMetricsPlugin());
 * ```
 */
interface MongooseSchema {
  pre: (hooks: string[], callback: (this: unknown) => void) => void;
}

export const createMongooseMetricsPlugin = (dbMetrics?: DatabaseMetrics) => {
  const metrics = dbMetrics || getDatabaseMetrics();

  return function mongooseMetricsPlugin(schema: MongooseSchema) {
    const operations = [
      'find',
      'findOne',
      'findOneAndUpdate',
      'findOneAndDelete',
      'updateOne',
      'updateMany',
      'deleteOne',
      'deleteMany',
      'save',
      'insertMany',
      'aggregate',
    ];

    operations.forEach((op) => {
      schema.pre([op], function (this: unknown) {
        const doc = this as { model?: { collection?: { name?: string } } };
        const collection = doc.model?.collection?.name || 'unknown';
        metrics.recordMongoOperation(op, collection);
      });
    });
  };
};
