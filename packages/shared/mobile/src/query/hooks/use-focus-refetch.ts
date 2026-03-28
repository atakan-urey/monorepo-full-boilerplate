import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient, QueryKey } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';

// ============================================
// Types
// ============================================

export interface UseFocusRefetchOptions {
  /** Query keys to refetch on focus */
  queryKeys: QueryKey[];
  /** Only refetch if data is stale (default: true) */
  onlyIfStale?: boolean;
  /** Minimum time between refetches in ms (default: 30000) */
  minInterval?: number;
  /** Enable/disable the hook (default: true) */
  enabled?: boolean;
}

// ============================================
// Hook
// ============================================

/**
 * Refetch queries when screen comes into focus
 *
 * @example
 * ```tsx
 * import { useFocusRefetch } from '@boilerplate/shared-mobile/query';
 *
 * function UserListScreen() {
 *   const { data } = useApiQuery({
 *     queryKey: ['users'],
 *     queryFn: getUsers,
 *   });
 *
 *   // Refetch when screen is focused
 *   useFocusRefetch({
 *     queryKeys: [['users']],
 *     minInterval: 60000, // At most once per minute
 *   });
 *
 *   return <FlatList data={data} ... />;
 * }
 * ```
 */
export function useFocusRefetch({
  queryKeys,
  onlyIfStale = true,
  minInterval = 30000,
  enabled = true,
}: UseFocusRefetchOptions) {
  const queryClient = useQueryClient();
  const lastRefetchTime = useRef<number>(0);

  const refetch = useCallback(() => {
    if (!enabled) return;

    const now = Date.now();
    if (now - lastRefetchTime.current < minInterval) {
      return;
    }

    lastRefetchTime.current = now;

    queryKeys.forEach((queryKey) => {
      if (onlyIfStale) {
        // Only refetch if the query is stale
        queryClient.invalidateQueries({ queryKey });
      } else {
        // Force refetch regardless of staleness
        queryClient.refetchQueries({ queryKey });
      }
    });
  }, [queryClient, queryKeys, onlyIfStale, minInterval, enabled]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  return { refetch };
}

// ============================================
// Refetch on App State Change
// ============================================

import { AppState, AppStateStatus } from 'react-native';

export interface UseAppStateRefetchOptions {
  /** Query keys to refetch on app foreground */
  queryKeys: QueryKey[];
  /** Only refetch if data is stale (default: true) */
  onlyIfStale?: boolean;
  /** Minimum time between refetches in ms (default: 60000) */
  minInterval?: number;
  /** Enable/disable the hook (default: true) */
  enabled?: boolean;
}

/**
 * Refetch queries when app comes to foreground
 *
 * @example
 * ```tsx
 * import { useAppStateRefetch } from '@boilerplate/shared-mobile/query';
 *
 * function App() {
 *   // Refetch user data when app comes to foreground
 *   useAppStateRefetch({
 *     queryKeys: [['currentUser'], ['notifications']],
 *     minInterval: 60000,
 *   });
 *
 *   return <Navigation />;
 * }
 * ```
 */
export function useAppStateRefetch({
  queryKeys,
  onlyIfStale = true,
  minInterval = 60000,
  enabled = true,
}: UseAppStateRefetchOptions) {
  const queryClient = useQueryClient();
  const lastRefetchTime = useRef<number>(0);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (!enabled) return;

    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      // App came to foreground
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        const now = Date.now();
        if (now - lastRefetchTime.current >= minInterval) {
          lastRefetchTime.current = now;

          queryKeys.forEach((queryKey) => {
            if (onlyIfStale) {
              queryClient.invalidateQueries({ queryKey });
            } else {
              queryClient.refetchQueries({ queryKey });
            }
          });
        }
      }

      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [queryClient, queryKeys, onlyIfStale, minInterval, enabled]);
}
