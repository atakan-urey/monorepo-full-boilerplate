'use client';

import { useMemo } from 'react';

/**
 * Extract the return URL from the current page's query parameters.
 * Router-agnostic: reads directly from window.location.
 *
 * @param paramName - Query parameter name (default: 'returnUrl')
 * @param fallback - Fallback URL if no return URL found (default: '/')
 *
 * @example
 * ```tsx
 * // URL: /login?returnUrl=%2Fdashboard%2Fsettings
 * const returnUrl = useReturnUrl('returnUrl', '/dashboard');
 * // returnUrl = '/dashboard/settings'
 * ```
 */
export function useReturnUrl(paramName: string = 'returnUrl', fallback: string = '/'): string {
  return useMemo(() => {
    if (typeof window === 'undefined') return fallback;

    const params = new URLSearchParams(window.location.search);
    const returnUrl = params.get(paramName);

    if (!returnUrl) return fallback;

    // Security: only allow relative URLs (prevent open redirect)
    try {
      const url = new URL(returnUrl, window.location.origin);
      if (url.origin !== window.location.origin) return fallback;
      return url.pathname + url.search;
    } catch {
      // If returnUrl is already a relative path
      if (returnUrl.startsWith('/')) return returnUrl;
      return fallback;
    }
  }, [paramName, fallback]);
}
