import { DataSource, DataSourceOptions } from 'typeorm';
import { createLogger } from '../logger';
import { getEnv } from './env.config';

const logger = createLogger('postgresql');

/**
 * PostgreSQL Connection Options
 */
export interface PostgreSQLOptions {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl?: boolean;
  synchronize?: boolean;
  logging?: boolean;
  entities?: string[];
  migrations?: string[];
  poolSize?: number;
}

/**
 * PostgreSQL Manager - Singleton connection manager
 */
export class PostgreSQLManager {
  private static instance: DataSource | null = null;

  /**
   * Initialize PostgreSQL connection
   */
  static async connect(options: PostgreSQLOptions): Promise<DataSource> {
    if (this.instance?.isInitialized) {
      logger.warn('PostgreSQL connection already established');
      return this.instance;
    }

    const { host, port, username, password, database, ...rest } = options;

    try {
      logger.info(`Connecting to PostgreSQL: ${host}:${port}/${database}`);

      const dataSourceOptions: DataSourceOptions = {
        type: 'postgres',
        host,
        port,
        username,
        password,
        database,
        ssl: rest.ssl ? { rejectUnauthorized: false } : false,
        synchronize: rest.synchronize ?? false,
        logging: rest.logging ?? false,
        entities: rest.entities || ['src/**/*.entity.ts'],
        migrations: rest.migrations || ['src/migrations/**/*.ts'],
        poolSize: rest.poolSize || 10,
        extra: {
          // Connection pool settings
          max: rest.poolSize || 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        },
      };

      this.instance = new DataSource(dataSourceOptions);
      await this.instance.initialize();

      logger.info('PostgreSQL connection established successfully');
      return this.instance;
    } catch (error: any) {
      logger.error('Failed to connect to PostgreSQL', { error: error.message });
      throw error;
    }
  }

  /**
   * Get the DataSource instance
   */
  static getInstance(): DataSource {
    if (!this.instance?.isInitialized) {
      throw new Error('PostgreSQL not initialized. Call PostgreSQLManager.connect() first.');
    }
    return this.instance;
  }

  /**
   * Close the PostgreSQL connection
   */
  static async disconnect(): Promise<void> {
    if (this.instance?.isInitialized) {
      await this.instance.destroy();
      this.instance = null;
      logger.info('PostgreSQL connection closed successfully');
    }
  }

  /**
   * Check if connected
   */
  static isConnected(): boolean {
    return this.instance?.isInitialized ?? false;
  }

  /**
   * Run migrations
   */
  static async runMigrations(): Promise<void> {
    if (!this.instance?.isInitialized) {
      throw new Error('PostgreSQL not initialized');
    }
    await this.instance.runMigrations();
    logger.info('Migrations executed successfully');
  }

  /**
   * Revert last migration
   */
  static async revertMigration(): Promise<void> {
    if (!this.instance?.isInitialized) {
      throw new Error('PostgreSQL not initialized');
    }
    await this.instance.undoLastMigration();
    logger.info('Last migration reverted successfully');
  }
}

/**
 * Create DataSource from environment variables (validated via Zod)
 */
export const createDataSource = async (): Promise<DataSource> => {
  const env = getEnv();

  const options: PostgreSQLOptions = {
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USER || 'postgres',
    password: env.DB_PASSWORD || 'postgres',
    database: env.DB_NAME,
    ssl: env.DB_SSL,
    synchronize: env.DB_SYNC,
    logging: env.DB_LOGGING,
  };

  return PostgreSQLManager.connect(options);
};
