import mongoose from 'mongoose';
import { createLogger } from '../logger';
import { getEnv } from './env.config';

const logger = createLogger('mongodb');

/**
 * MongoDB Connection Options
 */
export interface MongoDBOptions {
  uri: string;
  dbName?: string;
  maxPoolSize?: number;
  minPoolSize?: number;
  serverSelectionTimeoutMS?: number;
  heartbeatFrequencyMS?: number;
  retryWrites?: boolean;
  retryReads?: boolean;
}

/**
 * MongoDB Manager - Singleton connection manager
 */
export class MongoDBManager {
  private static instance: typeof mongoose | null = null;

  /**
   * Initialize MongoDB connection
   */
  static async connect(options: MongoDBOptions): Promise<typeof mongoose> {
    if (this.instance) {
      logger.warn('MongoDB connection already established');
      return this.instance;
    }

    const { uri, dbName, ...connectionOptions } = options;

    try {
      // Mask password in logs
      const maskedUri = uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@');
      logger.info(`Connecting to MongoDB: ${maskedUri.substring(0, 50)}...`);

      const connectOptions = {
        maxPoolSize: connectionOptions.maxPoolSize || 10,
        minPoolSize: connectionOptions.minPoolSize || 2,
        serverSelectionTimeoutMS: connectionOptions.serverSelectionTimeoutMS || 5000,
        heartbeatFrequencyMS: connectionOptions.heartbeatFrequencyMS || 10000,
        retryWrites: connectionOptions.retryWrites ?? true,
        retryReads: connectionOptions.retryReads ?? true,
        ...(dbName ? { dbName } : {}),
      };

      this.instance = await mongoose.connect(uri, connectOptions);

      // Connection event handlers
      mongoose.connection.on('connected', () => {
        logger.info('MongoDB connection established successfully');
      });

      mongoose.connection.on('error', (error) => {
        logger.error('MongoDB connection error', { error: error.message });
      });

      mongoose.connection.on('disconnected', () => {
        logger.warn('MongoDB connection disconnected');
      });

      mongoose.connection.on('reconnected', () => {
        logger.info('MongoDB connection reconnected');
      });

      return this.instance;
    } catch (error: any) {
      logger.error('Failed to connect to MongoDB', { error: error.message });
      throw error;
    }
  }

  /**
   * Get the mongoose instance
   */
  static getInstance(): typeof mongoose {
    if (!this.instance) {
      throw new Error('MongoDB not initialized. Call MongoDBManager.connect() first.');
    }
    return this.instance;
  }

  /**
   * Close the MongoDB connection
   */
  static async disconnect(): Promise<void> {
    if (this.instance) {
      await mongoose.connection.close();
      this.instance = null;
      logger.info('MongoDB connection closed successfully');
    }
  }

  /**
   * Check if connected
   */
  static isConnected(): boolean {
    return mongoose.connection.readyState === 1;
  }

  /**
   * Get connection status
   */
  static getStatus(): string {
    const states: Record<number, string> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    return states[mongoose.connection.readyState] || 'unknown';
  }
}

/**
 * Connect to MongoDB using environment variables (validated via Zod)
 */
export const connectMongoDB = async (): Promise<typeof mongoose> => {
  const env = getEnv();

  if (!env.MONGODB_URI) {
    throw new Error('MongoDB connection string not configured. Set MONGODB_URI');
  }

  const options: MongoDBOptions = { uri: env.MONGODB_URI };
  if (env.MONGODB_DATABASE) {
    options.dbName = env.MONGODB_DATABASE;
  }

  return MongoDBManager.connect(options);
};

/**
 * Close MongoDB connection
 */
export const closeMongoDB = async (): Promise<void> => {
  return MongoDBManager.disconnect();
};
