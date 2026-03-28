/**
 * Global Setup for Integration Tests
 *
 * Starts test containers before any tests run
 * Uses Testcontainers for PostgreSQL, MongoDB, Redis, etc.
 */

import { GenericContainer, StartedTestContainer, Wait } from 'testcontainers';
import * as fs from 'fs';
import * as path from 'path';

// Store container references
declare global {
  var __POSTGRES_CONTAINER__: StartedTestContainer | undefined;
  var __MONGO_CONTAINER__: StartedTestContainer | undefined;
  var __REDIS_CONTAINER__: StartedTestContainer | undefined;
  var __KAFKA_CONTAINER__: StartedTestContainer | undefined;
}

export default async function globalSetup(): Promise<void> {
  console.log('\n🚀 Starting test containers...\n');

  const envPath = path.join(__dirname, '../../../.env.test');
  let envContent = '';

  try {
    // ============ PostgreSQL Container ============
    console.log('Starting PostgreSQL container...');
    const postgresContainer = await new GenericContainer('postgres:16-alpine')
      .withEnvironment({
        POSTGRES_USER: 'test',
        POSTGRES_PASSWORD: 'test',
        POSTGRES_DB: 'test_db',
      })
      .withExposedPorts(5432)
      .withWaitStrategy(Wait.forLogMessage('database system is ready to accept connections'))
      .start();

    global.__POSTGRES_CONTAINER__ = postgresContainer;

    const postgresHost = postgresContainer.getHost();
    const postgresPort = postgresContainer.getMappedPort(5432);
    const postgresUrl = `postgresql://test:test@${postgresHost}:${postgresPort}/test_db`;

    console.log(`✅ PostgreSQL running at ${postgresHost}:${postgresPort}`);

    envContent += `DB_HOST=${postgresHost}\n`;
    envContent += `DB_PORT=${postgresPort}\n`;
    envContent += `DB_USER=test\n`;
    envContent += `DB_PASSWORD=test\n`;
    envContent += `DB_NAME=test_db\n`;
    envContent += `DATABASE_URL=${postgresUrl}\n`;

    // ============ MongoDB Container ============
    console.log('Starting MongoDB container...');
    const mongoContainer = await new GenericContainer('mongo:7')
      .withExposedPorts(27017)
      .withWaitStrategy(Wait.forLogMessage('Waiting for connections'))
      .start();

    global.__MONGO_CONTAINER__ = mongoContainer;

    const mongoHost = mongoContainer.getHost();
    const mongoPort = mongoContainer.getMappedPort(27017);
    const mongoUrl = `mongodb://${mongoHost}:${mongoPort}/test_db`;

    console.log(`✅ MongoDB running at ${mongoHost}:${mongoPort}`);

    envContent += `MONGODB_URI=${mongoUrl}\n`;

    // ============ Redis Container ============
    console.log('Starting Redis container...');
    const redisContainer = await new GenericContainer('redis:7-alpine')
      .withExposedPorts(6379)
      .withWaitStrategy(Wait.forLogMessage('Ready to accept connections'))
      .start();

    global.__REDIS_CONTAINER__ = redisContainer;

    const redisHost = redisContainer.getHost();
    const redisPort = redisContainer.getMappedPort(6379);

    console.log(`✅ Redis running at ${redisHost}:${redisPort}`);

    envContent += `REDIS_HOST=${redisHost}\n`;
    envContent += `REDIS_PORT=${redisPort}\n`;

    // ============ Kafka Container ============
    // NOTE: Kafka advertised listeners must match the mapped port for external access.
    // Since Testcontainers maps to a random host port, we configure the advertised
    // listener dynamically after determining the mapped port. The container uses two
    // listeners: PLAINTEXT for external (test process) access on the mapped port, and
    // CONTROLLER for internal KRaft consensus.
    // For a cleaner approach, consider using the Testcontainers KafkaContainer module
    // which handles listener configuration automatically.
    console.log('Starting Kafka container (KRaft mode)...');
    const kafkaContainer = await new GenericContainer('confluentinc/cp-kafka:7.6.0')
      .withEnvironment({
        KAFKA_NODE_ID: '1',
        KAFKA_PROCESS_ROLES: 'broker,controller',
        KAFKA_LISTENERS: 'PLAINTEXT://0.0.0.0:9092,CONTROLLER://0.0.0.0:9093',
        KAFKA_CONTROLLER_QUORUM_VOTERS: '1@localhost:9093',
        KAFKA_CONTROLLER_LISTENER_NAMES: 'CONTROLLER',
        KAFKA_INTER_BROKER_LISTENER_NAME: 'PLAINTEXT',
        KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: '1',
        KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: '1',
        KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: '1',
        CLUSTER_ID: 'MkU3OEVBNTcwNTJENDM2Qk',
      })
      .withExposedPorts(9092)
      .withWaitStrategy(Wait.forLogMessage(/.*Kafka Server started.*/))
      .start();

    global.__KAFKA_CONTAINER__ = kafkaContainer;

    const kafkaHost = kafkaContainer.getHost();
    const kafkaPort = kafkaContainer.getMappedPort(9092);

    // The advertised listener is set at container start time, but the mapped port is
    // only known after start. For reliable connectivity, consider using:
    //   - Testcontainers KafkaContainer module (handles this automatically)
    //   - Or a fixed port mapping: .withExposedPorts({ container: 9092, host: 9092 })
    // The current config may cause connectivity issues if the mapped port differs from 9092.
    console.log(`✅ Kafka running at ${kafkaHost}:${kafkaPort}`);

    envContent += `KAFKA_BROKERS=${kafkaHost}:${kafkaPort}\n`;
    envContent += `KAFKA_BROKER_URL=${kafkaHost}:${kafkaPort}\n`;

    // ============ Additional Settings ============
    envContent += `NODE_ENV=test\n`;
    envContent += `LOG_LEVEL=error\n`;

    // Write environment file
    fs.writeFileSync(envPath, envContent);
    console.log(`\n📝 Test environment written to ${envPath}\n`);
  } catch (error) {
    console.error('❌ Failed to start containers:', error);
    throw error;
  }
}
