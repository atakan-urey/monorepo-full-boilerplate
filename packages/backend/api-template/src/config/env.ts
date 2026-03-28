import { z } from 'zod';
import { baseEnvSchema, createEnvConfig } from '@boilerplate/shared-backend';

/**
 * API Template Environment Configuration
 *
 * Extends the shared base schema (NODE_ENV, PORT, DB_*, REDIS_*, JWT_*, CORS_ORIGIN, etc.)
 * with template-specific fields. Base fields are inherited automatically.
 *
 * @see packages/shared/backend/src/config/env.config.ts for base schema
 */

/** Custom shape for this template's additional env vars */
const customEnvShape = {
  // Overrides -- different defaults/constraints from base schema
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().min(32).optional(),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  DB_USER: z.string().default('postgres'),
  DB_PASSWORD: z.string().default('postgres'),
  DB_NAME: z.string().default('myapp'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  // Template-specific fields
  API_VERSION: z.string().default('v1'),
  SERVICE_VERSION: z.string().default('1.0.0'),

  // Encryption
  ENCRYPTION_KEY: z.string().length(32).optional(),

  // Alert Routing - Telegram (optional)
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_ID: z.string().optional(),
  TELEGRAM_CHAT_ID_CRITICAL: z.string().optional(),

  // Alert Routing - Slack (optional)
  SLACK_WEBHOOK_URL: z.string().url().optional(),
  SLACK_CHANNEL_CRITICAL: z.string().default('#alerts-critical'),
  SLACK_CHANNEL_WARNING: z.string().default('#alerts-warning'),

  // AWS S3 (optional)
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_REGION: z.string().default('eu-central-1'),
  AWS_S3_BUCKET: z.string().optional(),

  // AI / LLM (optional)
  GOOGLE_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),

  MESSAGE_BROKER_TYPE: z.string().optional(),
};

/**
 * Combined Zod schema (base + custom) for use with NestJS ConfigModule.validate()
 */
export const envSchema = baseEnvSchema.extend(customEnvShape);

/**
 * Validated env singleton (parsed at import time via createEnvConfig).
 * Use this for non-NestJS contexts (CLI scripts, migrations).
 */
export const env = createEnvConfig(customEnvShape);

export type Env = typeof env;
