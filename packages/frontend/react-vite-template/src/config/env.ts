import { z } from 'zod';

/**
 * React Vite Template Environment Configuration
 *
 * Validates VITE_* environment variables at startup.
 * Uses import.meta.env (Vite convention).
 * Logs a warning on invalid config but does not crash.
 */
const envSchema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:3000/api/v1'),
});

function validateEnv() {
  const parsed = envSchema.safeParse({
    VITE_API_URL: import.meta.env['VITE_API_URL'],
  });

  if (!parsed.success) {
    console.error('[env] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  }

  return parsed.data ?? envSchema.parse({});
}

export const env = validateEnv();

export type Env = z.infer<typeof envSchema>;
