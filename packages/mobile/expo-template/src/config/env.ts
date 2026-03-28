import { z } from 'zod';

/**
 * Expo Template Environment Configuration
 *
 * Validates EXPO_PUBLIC_* environment variables at startup.
 * Logs a warning on invalid config but does not crash.
 */
const envSchema = z.object({
  EXPO_PUBLIC_API_URL: z.string().url().default('http://localhost:3000/api/v1'),
});

function validateEnv() {
  const parsed = envSchema.safeParse({
    EXPO_PUBLIC_API_URL: process.env['EXPO_PUBLIC_API_URL'],
  });

  if (!parsed.success) {
    console.error('[env] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  }

  return parsed.data ?? envSchema.parse({});
}

export const env = validateEnv();

export type Env = z.infer<typeof envSchema>;
