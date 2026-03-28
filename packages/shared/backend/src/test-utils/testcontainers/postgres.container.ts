/**
 * PostgreSQL Testcontainer Setup
 *
 * Provides PostgreSQL container for integration tests
 */

import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { DataSource } from 'typeorm';

export interface PostgresTestConfig {
  database?: string;
  username?: string;
  password?: string;
  image?: string;
}

export class PostgresTestContainer {
  private container: StartedPostgreSqlContainer | null = null;
  private dataSource: DataSource | null = null;
  private config: Required<PostgresTestConfig>;

  constructor(config: PostgresTestConfig = {}) {
    this.config = {
      database: config.database || 'test_db',
      username: config.username || 'test_user',
      password: config.password || 'test_pass',
      image: config.image || 'postgres:15-alpine',
    };
  }

  async start(): Promise<void> {
    console.log('🐘 Starting PostgreSQL container...');

    this.container = await new PostgreSqlContainer(this.config.image)
      .withDatabase(this.config.database)
      .withUsername(this.config.username)
      .withPassword(this.config.password)
      .withReuse()
      .start();

    console.log('✅ PostgreSQL container started');
  }

  async stop(): Promise<void> {
    if (this.dataSource?.isInitialized) {
      await this.dataSource.destroy();
    }

    if (this.container) {
      console.log('🛑 Stopping PostgreSQL container...');
      await this.container.stop();
      this.container = null;
      console.log('✅ PostgreSQL container stopped');
    }
  }

  getConnectionString(): string {
    if (!this.container) {
      throw new Error('PostgreSQL container not started. Call start() first.');
    }
    return this.container.getConnectionUri();
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  async getDataSource(entities: (Function | string)[] = []): Promise<DataSource> {
    if (!this.container) {
      throw new Error('PostgreSQL container not started. Call start() first.');
    }

    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }

    this.dataSource = new DataSource({
      type: 'postgres',
      host: this.container.getHost(),
      port: this.container.getPort(),
      username: this.config.username,
      password: this.config.password,
      database: this.config.database,
      entities,
      synchronize: true,
      logging: false,
      dropSchema: false,
    });

    await this.dataSource.initialize();
    return this.dataSource;
  }

  async clearDatabase(): Promise<void> {
    if (!this.dataSource?.isInitialized) {
      return;
    }

    const entities = this.dataSource.entityMetadatas;

    for (const entity of entities) {
      const repository = this.dataSource.getRepository(entity.name);
      await repository.clear();
    }
  }
}

// Singleton instances
let postgresContainer: PostgresTestContainer | null = null;

export const setupPostgres = async (
  config?: PostgresTestConfig,
): Promise<PostgresTestContainer> => {
  if (!postgresContainer) {
    postgresContainer = new PostgresTestContainer(config);
    await postgresContainer.start();
  }
  return postgresContainer;
};

export const teardownPostgres = async (): Promise<void> => {
  if (postgresContainer) {
    await postgresContainer.stop();
    postgresContainer = null;
  }
};

export const getPostgresContainer = (): PostgresTestContainer | null => {
  return postgresContainer;
};
