// Query Client - mobile-specific configuration
export { createMobileQueryClient, mobileQueryConfig } from './query-client';

// Query Key Factory - local copy (decoupled from shared-frontend)
export { createQueryKeys } from './query-keys';

// Query Provider - mobile-specific
export { MobileQueryProvider, setupOnlineManager, setupFocusManager } from './query-provider';

// Hooks - local copies (decoupled from shared-frontend)
export {
  useApiQuery,
  useConditionalQuery,
  useApiMutation,
  useOptimisticMutation,
  type ApiQueryOptions,
  type ApiMutationOptions,
  type OptimisticMutationOptions,
} from './hooks';

// Mobile-specific hooks
export { useFocusRefetch, useAppStateRefetch } from './hooks/use-focus-refetch';
export type { UseFocusRefetchOptions, UseAppStateRefetchOptions } from './hooks/use-focus-refetch';

// Re-export commonly used types from TanStack Query
export {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

export type {
  QueryKey,
  UseQueryOptions,
  UseMutationOptions,
  UseInfiniteQueryOptions,
} from '@tanstack/react-query';
