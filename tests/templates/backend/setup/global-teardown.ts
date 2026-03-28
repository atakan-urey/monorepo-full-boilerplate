/**
 * Global Teardown for Integration Tests
 *
 * Stops all test containers after tests complete
 */

import * as fs from 'fs';
import * as path from 'path';

declare global {
  var __POSTGRES_CONTAINER__: any;
  var __MONGO_CONTAINER__: any;
  var __REDIS_CONTAINER__: any;
  var __KAFKA_CONTAINER__: any;
}

export default async function globalTeardown(): Promise<void> {
  console.log('\n🧹 Stopping test containers...\n');

  try {
    // Stop PostgreSQL
    if (global.__POSTGRES_CONTAINER__) {
      await global.__POSTGRES_CONTAINER__.stop();
      console.log('✅ PostgreSQL container stopped');
    }

    // Stop MongoDB
    if (global.__MONGO_CONTAINER__) {
      await global.__MONGO_CONTAINER__.stop();
      console.log('✅ MongoDB container stopped');
    }

    // Stop Redis
    if (global.__REDIS_CONTAINER__) {
      await global.__REDIS_CONTAINER__.stop();
      console.log('✅ Redis container stopped');
    }

    // Stop Kafka
    if (global.__KAFKA_CONTAINER__) {
      await global.__KAFKA_CONTAINER__.stop();
      console.log('✅ Kafka container stopped');
    }

    // Clean up .env.test file
    const envPath = path.join(__dirname, '../../../.env.test');
    if (fs.existsSync(envPath)) {
      fs.unlinkSync(envPath);
      console.log('✅ Test environment file cleaned up');
    }

    console.log('\n✨ All containers stopped successfully\n');
  } catch (error) {
    console.error('❌ Error stopping containers:', error);
  }
}
