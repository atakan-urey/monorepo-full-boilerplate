/**
 * MongoDB Testcontainer Setup
 *
 * Provides MongoDB container for integration tests
 */

import { MongoDBContainer, StartedMongoDBContainer } from '@testcontainers/mongodb';
import mongoose, { Connection } from 'mongoose';

export interface MongoTestConfig {
  image?: string;
}

export class MongoTestContainer {
  private container: StartedMongoDBContainer | null = null;
  private connection: Connection | null = null;
  private config: Required<MongoTestConfig>;

  constructor(config: MongoTestConfig = {}) {
    this.config = {
      image: config.image || 'mongo:6',
    };
  }

  async start(): Promise<void> {
    console.log('🍃 Starting MongoDB container...');

    this.container = await new MongoDBContainer(this.config.image).withReuse().start();

    console.log('✅ MongoDB container started');
  }

  async stop(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }

    if (this.container) {
      console.log('🛑 Stopping MongoDB container...');
      await this.container.stop();
      this.container = null;
      console.log('✅ MongoDB container stopped');
    }
  }

  getConnectionString(): string {
    if (!this.container) {
      throw new Error('MongoDB container not started. Call start() first.');
    }
    return this.container.getConnectionString();
  }

  async getConnection(): Promise<Connection> {
    if (!this.container) {
      throw new Error('MongoDB container not started. Call start() first.');
    }

    if (this.connection) {
      return this.connection;
    }

    const uri = this.getConnectionString();
    await mongoose.connect(uri);
    this.connection = mongoose.connection;

    return this.connection;
  }

  async clearDatabase(): Promise<void> {
    if (!this.connection) {
      return;
    }

    const collections = await this.connection.db?.collections();
    if (collections) {
      for (const collection of collections) {
        await collection.deleteMany({});
      }
    }
  }
}

// Singleton instances
let mongoContainer: MongoTestContainer | null = null;

export const setupMongo = async (config?: MongoTestConfig): Promise<MongoTestContainer> => {
  if (!mongoContainer) {
    mongoContainer = new MongoTestContainer(config);
    await mongoContainer.start();
  }
  return mongoContainer;
};

export const teardownMongo = async (): Promise<void> => {
  if (mongoContainer) {
    await mongoContainer.stop();
    mongoContainer = null;
  }
};

export const getMongoContainer = (): MongoTestContainer | null => {
  return mongoContainer;
};
