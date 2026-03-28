import { z } from 'zod';

/**
 * Next.js Template Environment Configuration
 *
 * Validates NEXT_PUBLIC_* environment variables at startup.
 * Logs a warning on invalid config but does not crash (frontend should degrade gracefully).
 */
const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url().default('http://localhost:3000/api/v1'),
  NEXT_PUBLIC_SKIP_AUTH: z.coerce.boolean().default(false),
});

function validateEnv() {
  const parsed = envSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env['NEXT_PUBLIC_API_URL'],
    NEXT_PUBLIC_SKIP_AUTH: process.env['NEXT_PUBLIC_SKIP_AUTH'],
  });

  if (!parsed.success) {
    console.error('[env] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  }

  return parsed.data ?? envSchema.parse({});
}

export const env = validateEnv();

export type Env = z.infer<typeof envSchema>;
