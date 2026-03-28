import { z } from 'zod';
import { createLogger } from '../logger';

const logger = createLogger('config');

/**
 * Base Environment Configuration Schema using Zod
 */
export const baseEnvSchema = z
  .object({
    // Application
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(3000),
    HOST: z.string().default('0.0.0.0'),
    LOG_LEVEL: z
      .enum(['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'])
      .default('info'),

    // Database - PostgreSQL
    DB_HOST: z.string().default('localhost'),
    DB_PORT: z.coerce.number().default(5432),
    DB_USER: z.string().optional(),
    DB_PASSWORD: z.string().optional(),
    DB_NAME: z.string().default('app'),
    DB_SSL: z.coerce.boolean().default(false),
    DB_SYNC: z.coerce.boolean().default(false),
    DB_LOGGING: z.coerce.boolean().default(false),

    // Database - MongoDB
    MONGODB_URI: z.string().optional(),
    MONGODB_DATABASE: z.string().optional(),

    // Redis
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().default(6379),
    REDIS_PASSWORD: z.string().optional(),
    REDIS_DB: z.coerce.number().optional(),

    // Kafka
    KAFKA_BROKERS: z.string().optional(),
    KAFKA_CLIENT_ID: z.string().optional(),
    KAFKA_GROUP_ID: z.string().optional(),

    // Meilisearch
    MEILISEARCH_HOST: z.string().default('localhost'),
    MEILISEARCH_PORT: z.coerce.number().default(7700),
    MEILISEARCH_API_KEY: z.string().optional(),
    MEILISEARCH_MASTER_KEY: z.string().optional(),

    // JWT — optional in base; API templates MUST override to z.string().min(32)
    JWT_SECRET: z.string().optional(),
    JWT_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_SECRET: z.string().optional(),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

    // CORS
    CORS_ORIGIN: z.string().default('http://localhost:3000'),

    // Rate Limiting
    RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000), // 15 minutes
    RATE_LIMIT_MAX: z.coerce.number().default(100),
  })
  .passthrough(); // Allow additional env vars

/**
 * Base Environment Configuration Type
 */
export type BaseEnvConfig = z.infer<typeof baseEnvSchema>;

/**
 * Validate environment variables
 */
export function validateEnv(): BaseEnvConfig {
  const result = baseEnvSchema.safeParse(process.env);

  if (!result.success) {
    const errorMessages = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join(', ');
    logger.error(`Environment validation failed: ${errorMessages}`);
    throw new Error(`Environment validation failed: ${errorMessages}`);
  }

  return result.data;
}

/**
 * Validate environment with custom schema
 */
export function validateEnvWithSchema<T>(schema: z.ZodType<T>): T {
  const result = schema.safeParse(process.env);

  if (!result.success) {
    const errorMessages = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join(', ');
    logger.error(`Environment validation failed: ${errorMessages}`);
    throw new Error(`Environment validation failed: ${errorMessages}`);
  }

  return result.data;
}

/**
 * Create environment configuration with custom schema.
 * Also populates the getEnv() cache so shared configs don't re-validate.
 */
export function createEnvConfig<T extends z.ZodRawShape>(
  customShape: T,
): z.infer<ReturnType<typeof baseEnvSchema.extend<T>>> {
  const schema = baseEnvSchema.extend(customShape);
  const result = validateEnvWithSchema(schema);
  // Pre-populate the base cache so getEnv() doesn't re-validate
  cachedEnv = result as BaseEnvConfig;
  return result;
}

/**
 * Default environment configuration (cached singleton)
 */
let cachedEnv: BaseEnvConfig | null = null;

export function getEnv(): BaseEnvConfig {
  if (!cachedEnv) {
    cachedEnv = validateEnv();
  }
  return cachedEnv;
}

/**
 * Reset the env cache. Useful for tests that modify process.env.
 */
export function resetEnvCache(): void {
  cachedEnv = null;
}
