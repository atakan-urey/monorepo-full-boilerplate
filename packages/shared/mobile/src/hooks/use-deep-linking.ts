import { useEffect, useState, useCallback, useRef } from 'react';
import type { AxiosInstance } from 'axios';

// ============================================
// Types
// ============================================

export interface DeepLinkRoute {
  /** URL path pattern, e.g. 'orders/:id', 'reset-password', ':code' */
  pattern: string;
  /** Expo Router format route, e.g. '/(app)/orders/[id]' */
  route: string;
  /** Optional transform for extracted params before passing to navigate */
  transform?: (params: Record<string, string>) => Record<string, string>;
}

export interface UseDeepLinkingOptions {
  /** App URL scheme, e.g. 'myapp' */
  scheme: string;
  /** Route definitions for pattern matching */
  routes: DeepLinkRoute[];
  /** Endpoint for resolving short links, e.g. '/short-links/resolve' */
  shortLinkEndpoint?: string;
  /** Navigation function called when a route matches */
  navigate: (route: string, params?: Record<string, string>) => void;
  /** Called when no route matches the incoming URL */
  onUnmatched?: (url: string) => void;
  /** Axios instance for short link resolution */
  apiClient?: AxiosInstance;
}

export interface UseDeepLinkingResult {
  /** Manually handle a URL (useful for testing or manual triggers) */
  handleUrl: (url: string) => Promise<void>;
  /** Last URL that was processed */
  lastUrl: string | null;
}

// ============================================
// Dynamic import types
// ============================================

type ExpoLinkingModule = {
  addEventListener: (
    type: 'url',
    handler: (event: { url: string }) => void,
  ) => { remove: () => void };
  getInitialURL: () => Promise<string | null>;
};

// ============================================
// Pattern Matching Helpers
// ============================================

function extractPathFromUrl(url: string, scheme: string): string | null {
  // Handle scheme://path and https://domain/path formats
  const schemePrefix = `${scheme}://`;
  if (url.startsWith(schemePrefix)) {
    return url.slice(schemePrefix.length).split('?')[0] ?? null;
  }

  // Handle universal links (https://domain/path)
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\//, '');
    return path || null;
  } catch {
    return null;
  }
}

function matchRoute(
  path: string,
  routes: DeepLinkRoute[],
): { route: DeepLinkRoute; params: Record<string, string> } | null {
  const pathSegments = path.split('/').filter(Boolean);

  for (const routeDef of routes) {
    const patternSegments = routeDef.pattern.split('/').filter(Boolean);

    if (patternSegments.length !== pathSegments.length) {
      continue;
    }

    const params: Record<string, string> = {};
    let matched = true;

    for (let i = 0; i < patternSegments.length; i++) {
      const patternSeg = patternSegments[i]!;
      const pathSeg = pathSegments[i]!;

      if (patternSeg.startsWith(':')) {
        // Dynamic parameter segment
        const paramName = patternSeg.slice(1);
        params[paramName] = decodeURIComponent(pathSeg);
      } else if (patternSeg !== pathSeg) {
        matched = false;
        break;
      }
    }

    if (matched) {
      return { route: routeDef, params };
    }
  }

  return null;
}

// ============================================
// Hook
// ============================================

/**
 * Deep linking hook for React Native / Expo apps.
 *
 * Handles both cold start (getInitialURL) and warm start (addEventListener)
 * deep links. Supports pattern matching with :param placeholders and
 * optional short link resolution via API.
 *
 * Uses dynamic import for expo-linking (optional peer dependency).
 */
export function useDeepLinking(options: UseDeepLinkingOptions): UseDeepLinkingResult {
  const { scheme, routes, shortLinkEndpoint, navigate, onUnmatched, apiClient } = options;

  const [lastUrl, setLastUrl] = useState<string | null>(null);

  // Keep refs for stable callback access
  const routesRef = useRef(routes);
  routesRef.current = routes;

  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const onUnmatchedRef = useRef(onUnmatched);
  onUnmatchedRef.current = onUnmatched;

  const handleUrl = useCallback(
    async (url: string): Promise<void> => {
      if (!url) return;

      setLastUrl(url);

      const path = extractPathFromUrl(url, scheme);
      if (!path) {
        onUnmatchedRef.current?.(url);
        return;
      }

      // Try direct route matching
      const match = matchRoute(path, routesRef.current);

      if (match) {
        const params = match.route.transform ? match.route.transform(match.params) : match.params;
        navigateRef.current(match.route.route, params);
        return;
      }

      // If no direct match and shortLinkEndpoint is configured, try resolving as short link
      if (shortLinkEndpoint && apiClient) {
        try {
          const response = await apiClient.get<{ redirectUrl: string }>(shortLinkEndpoint, {
            params: { code: path },
          });

          const redirectUrl = response.data?.redirectUrl;
          if (redirectUrl) {
            const redirectPath = extractPathFromUrl(redirectUrl, scheme);
            if (redirectPath) {
              const redirectMatch = matchRoute(redirectPath, routesRef.current);
              if (redirectMatch) {
                const params = redirectMatch.route.transform
                  ? redirectMatch.route.transform(redirectMatch.params)
                  : redirectMatch.params;
                navigateRef.current(redirectMatch.route.route, params);
                return;
              }
            }
          }
        } catch {
          // Short link resolution failed, fall through to onUnmatched
        }
      }

      onUnmatchedRef.current?.(url);
    },
    [scheme, shortLinkEndpoint, apiClient],
  );

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let mounted = true;

    async function setup(): Promise<void> {
      let Linking: ExpoLinkingModule | null = null;

      try {
        Linking = (await import('expo-linking')) as ExpoLinkingModule;
      } catch {
        // expo-linking not available
        return;
      }

      if (!mounted || !Linking) return;

      // Cold start: check if app was opened via a deep link
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl && mounted) {
          await handleUrl(initialUrl);
        }
      } catch {
        // getInitialURL failed
      }

      // Warm start: listen for incoming deep links
      subscription = Linking.addEventListener('url', (event: { url: string }) => {
        if (mounted) {
          void handleUrl(event.url);
        }
      });
    }

    void setup();

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [handleUrl]);

  return {
    handleUrl,
    lastUrl,
  };
}
