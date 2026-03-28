import { QueryClient, QueryClientConfig } from '@tanstack/react-query';

// ============================================
// Default Query Client Configuration
// ============================================

export const defaultQueryConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (formerly cacheTime)
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error instanceof Error && 'status' in error) {
          const status = (error as Error & { status: number }).status;
          if (status >= 400 && status < 500) {
            return false;
          }
        }
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
    },
  },
};

// ============================================
// Query Client Factory
// ============================================

/**
 * Create a configured QueryClient instance
 *
 * @example
 * ```tsx
 * import { createQueryClient } from '@boilerplate/shared-frontend/query';
 *
 * const queryClient = createQueryClient();
 *
 * function App() {
 *   return (
 *     <QueryClientProvider client={queryClient}>
 *       <YourApp />
 *     </QueryClientProvider>
 *   );
 * }
 * ```
 */
export function createQueryClient(config?: QueryClientConfig): QueryClient {
  return new QueryClient({
    ...defaultQueryConfig,
    ...config,
    defaultOptions: {
      ...defaultQueryConfig.defaultOptions,
      ...config?.defaultOptions,
      queries: {
        ...defaultQueryConfig.defaultOptions?.queries,
        ...config?.defaultOptions?.queries,
      },
      mutations: {
        ...defaultQueryConfig.defaultOptions?.mutations,
        ...config?.defaultOptions?.mutations,
      },
    },
  });
}

// ============================================
// Query Key Factory
// ============================================

/**
 * Create type-safe query keys
 *
 * @example
 * ```typescript
 * const userKeys = createQueryKeys('users', {
 *   all: null,
 *   lists: null,
 *   list: (filters: UserFilters) => filters,
 *   details: null,
 *   detail: (id: string) => id,
 * });
 *
 * // Usage
 * userKeys.all // ['users']
 * userKeys.lists // ['users', 'list']
 * userKeys.list({ status: 'active' }) // ['users', 'list', { status: 'active' }]
 * userKeys.details // ['users', 'detail']
 * userKeys.detail('123') // ['users', 'detail', '123']
 * ```
 */
export function createQueryKeys<
  TScope extends string,
  TDefinitions extends Record<string, null | ((...args: unknown[]) => unknown)>,
>(scope: TScope, definitions: TDefinitions) {
  type Keys = {
    [K in keyof TDefinitions]: TDefinitions[K] extends null
      ? readonly [TScope, ...(K extends 'all' ? [] : [K])]
      : TDefinitions[K] extends (...args: infer A) => infer R
        ? (...args: A) => readonly [TScope, K, R]
        : never;
  };

  const keys = {} as Keys;

  for (const key in definitions) {
    const definition = definitions[key];

    if (definition === null) {
      if (key === 'all') {
        (keys as Record<string, unknown>)[key] = [scope] as const;
      } else {
        (keys as Record<string, unknown>)[key] = [scope, key] as const;
      }
    } else {
      (keys as Record<string, unknown>)[key] = (...args: unknown[]) =>
        [scope, key, (definition as (...args: unknown[]) => unknown)(...args)] as const;
    }
  }

  return keys;
}
