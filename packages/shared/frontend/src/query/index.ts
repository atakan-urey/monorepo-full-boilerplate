// Query Client
export { createQueryClient, defaultQueryConfig, createQueryKeys } from './query-client';

// Query Provider
export { QueryProvider, DevtoolsWrapper } from './query-provider';

// Hooks
export * from './hooks';

// Re-export commonly used types from TanStack Query
export {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';

export type {
  QueryClient,
  QueryKey,
  UseQueryOptions,
  UseMutationOptions,
  UseInfiniteQueryOptions,
  QueryObserverResult,
  MutationObserverResult,
} from '@tanstack/react-query';
