import { MeiliSearch } from 'meilisearch';
import { createLogger } from '../logger';
import { getEnv } from './env.config';

const logger = createLogger('meilisearch');

/**
 * Meilisearch Connection Options
 */
export interface MeilisearchOptions {
  host: string;
  port: number;
  apiKey?: string;
  requestTimeout?: number;
}

/**
 * Meilisearch Manager - Singleton connection manager
 *
 * Follows the same pattern as RedisManager and PostgreSQLManager.
 *
 * @example
 * ```typescript
 * // Connect
 * await MeilisearchManager.connect({ host: 'localhost', port: 7700 });
 *
 * // Use
 * const client = MeilisearchManager.getInstance();
 * const results = await client.index('users').search('ali');
 *
 * // Disconnect
 * await MeilisearchManager.disconnect();
 * ```
 */
export class MeilisearchManager {
  private static instance: MeiliSearch | null = null;

  /**
   * Build Meilisearch URL from options
   */
  private static buildUrl(options: MeilisearchOptions): string {
    return `http://${options.host}:${options.port}`;
  }

  /**
   * Initialize Meilisearch connection
   */
  static async connect(options: MeilisearchOptions): Promise<MeiliSearch> {
    if (this.instance) {
      logger.warn('Meilisearch connection already established');
      return this.instance;
    }

    try {
      const url = this.buildUrl(options);
      logger.info(`Connecting to Meilisearch: ${options.host}:${options.port}`);

      const config: { host: string; apiKey?: string; timeout?: number } = {
        host: url,
      };
      if (options.apiKey) {
        config.apiKey = options.apiKey;
      }
      if (options.requestTimeout) {
        config.timeout = options.requestTimeout;
      }
      this.instance = new MeiliSearch(config);

      // Verify connection
      const health = await this.instance.health();
      if (health.status === 'available') {
        logger.info('Meilisearch connection established successfully');
      }

      return this.instance;
    } catch (error: any) {
      logger.error('Failed to connect to Meilisearch', {
        error: error.message,
      });
      this.instance = null;
      throw error;
    }
  }

  /**
   * Get the MeiliSearch client instance
   */
  static getInstance(): MeiliSearch {
    if (!this.instance) {
      throw new Error('Meilisearch not initialized. Call MeilisearchManager.connect() first.');
    }
    return this.instance;
  }

  /**
   * Close the Meilisearch connection
   */
  static async disconnect(): Promise<void> {
    if (this.instance) {
      this.instance = null;
      logger.info('Meilisearch connection closed successfully');
    }
  }

  /**
   * Check if connected
   */
  static isConnected(): boolean {
    return this.instance !== null;
  }

  /**
   * Health check
   */
  static async healthCheck(): Promise<boolean> {
    if (!this.instance) return false;
    try {
      const health = await this.instance.health();
      return health.status === 'available';
    } catch {
      return false;
    }
  }

  /**
   * Get Meilisearch version info
   */
  static async getVersion(): Promise<Record<string, unknown>> {
    const client = this.getInstance();
    return client.getVersion();
  }

  /**
   * Get stats for all indexes
   */
  static async getStats() {
    const client = this.getInstance();
    return client.getStats();
  }
}

/**
 * Create Meilisearch client from environment variables (validated via Zod)
 */
export const createMeilisearchClient = async (): Promise<MeiliSearch> => {
  const env = getEnv();

  const options: MeilisearchOptions = {
    host: env.MEILISEARCH_HOST,
    port: env.MEILISEARCH_PORT,
  };

  const apiKey = env.MEILISEARCH_API_KEY || env.MEILISEARCH_MASTER_KEY;
  if (apiKey) {
    options.apiKey = apiKey;
  }

  return MeilisearchManager.connect(options);
};
