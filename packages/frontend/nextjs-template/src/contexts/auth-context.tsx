'use client';

/**
 * Re-export shared auth context.
 * Consumers can import from '@/contexts/auth-context' or directly from '@boilerplate/shared-frontend/auth'.
 */
export { AuthProvider, useAuth } from '@boilerplate/shared-frontend/auth';
export type { AuthProviderProps, AuthContextType } from '@boilerplate/shared-frontend/auth';
