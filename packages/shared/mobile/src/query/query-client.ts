import { QueryClient, QueryClientConfig } from '@tanstack/react-query';

// ============================================
// Mobile-Optimized Query Client Configuration
// ============================================

export const mobileQueryConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error instanceof Error && 'status' in error) {
          const status = (error as Error & { status: number }).status;
          if (status >= 400 && status < 500) {
            return false;
          }
        }
        // Fewer retries on mobile to save battery/data
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Mobile-specific: don't refetch on window focus (app resume)
      // Use useFocusRefetch hook instead for controlled refetching
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      // Network mode for offline support
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: false,
      networkMode: 'offlineFirst',
    },
  },
};

// ============================================
// Query Client Factory
// ============================================

/**
 * Create a configured QueryClient for React Native
 *
 * @example
 * ```tsx
 * import { createMobileQueryClient } from '@boilerplate/shared-mobile/query';
 *
 * const queryClient = createMobileQueryClient();
 *
 * function App() {
 *   return (
 *     <QueryClientProvider client={queryClient}>
 *       <Navigation />
 *     </QueryClientProvider>
 *   );
 * }
 * ```
 */
export function createMobileQueryClient(config?: QueryClientConfig): QueryClient {
  return new QueryClient({
    ...mobileQueryConfig,
    ...config,
    defaultOptions: {
      ...mobileQueryConfig.defaultOptions,
      ...config?.defaultOptions,
      queries: {
        ...mobileQueryConfig.defaultOptions?.queries,
        ...config?.defaultOptions?.queries,
      },
      mutations: {
        ...mobileQueryConfig.defaultOptions?.mutations,
        ...config?.defaultOptions?.mutations,
      },
    },
  });
}

// Query Key Factory - local copy (decoupled from shared-frontend)
// Use: import { createQueryKeys } from '@boilerplate/shared-mobile/query';
// See: ./query-keys.ts
