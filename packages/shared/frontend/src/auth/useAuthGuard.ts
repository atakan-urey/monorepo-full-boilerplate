'use client';

import { useMemo } from 'react';

import type { AuthGuardConfig } from '@boilerplate/types';

import { useAuth } from './AuthContext';

export interface AuthGuardState {
  /** Whether user is authenticated */
  isAuthenticated: boolean;
  /** Whether auth check is still loading */
  isLoading: boolean;
  /** Whether the guard should trigger a redirect to login */
  shouldRedirect: boolean;
  /** The URL to redirect to (loginPath + returnUrl param) */
  redirectUrl: string;
}

/**
 * Hook that evaluates whether the current user passes an auth guard.
 * Returns state only — does NOT perform navigation.
 * Each template uses its own router to handle the redirect.
 *
 * @example
 * ```tsx
 * const guard = useAuthGuard({ loginPath: '/login', homePath: '/' });
 * if (guard.shouldRedirect) {
 *   router.push(guard.redirectUrl);
 * }
 * ```
 */
export function useAuthGuard(config: AuthGuardConfig): AuthGuardState {
  const { loginPath, returnUrlParam = 'returnUrl' } = config;
  const { isAuthenticated, isLoading } = useAuth();

  return useMemo(() => {
    const shouldRedirect = !isLoading && !isAuthenticated;

    // Build redirect URL with return path
    let redirectUrl = loginPath;
    if (shouldRedirect && typeof window !== 'undefined') {
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath !== loginPath) {
        const separator = loginPath.includes('?') ? '&' : '?';
        redirectUrl = `${loginPath}${separator}${returnUrlParam}=${encodeURIComponent(currentPath)}`;
      }
    }

    return {
      isAuthenticated,
      isLoading,
      shouldRedirect,
      redirectUrl,
    };
  }, [isAuthenticated, isLoading, loginPath, returnUrlParam]);
}
