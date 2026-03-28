'use client';

import { useMemo } from 'react';

import { useAuth } from './AuthContext';

export interface GuestGuardState {
  /** Whether user is authenticated (should be redirected away) */
  isAuthenticated: boolean;
  /** Whether auth check is still loading */
  isLoading: boolean;
  /** Whether the guard should trigger a redirect to home */
  shouldRedirect: boolean;
  /** The URL to redirect to */
  redirectUrl: string;
}

/**
 * Hook for guest-only pages (login, register, etc.).
 * If user is already authenticated, indicates they should be redirected to homePath.
 * Returns state only — does NOT perform navigation.
 *
 * @example
 * ```tsx
 * const guard = useGuestGuard('/dashboard');
 * if (guard.shouldRedirect) {
 *   router.push(guard.redirectUrl);
 * }
 * ```
 */
export function useGuestGuard(homePath: string): GuestGuardState {
  const { isAuthenticated, isLoading } = useAuth();

  return useMemo(
    () => ({
      isAuthenticated,
      isLoading,
      shouldRedirect: !isLoading && isAuthenticated,
      redirectUrl: homePath,
    }),
    [isAuthenticated, isLoading, homePath],
  );
}
