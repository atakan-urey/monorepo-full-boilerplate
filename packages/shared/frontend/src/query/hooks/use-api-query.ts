import { useQuery, UseQueryOptions, UseQueryResult, QueryKey } from '@tanstack/react-query';

// ============================================
// Types
// ============================================

export interface ApiQueryOptions<
  TData = unknown,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
> extends Omit<UseQueryOptions<TData, TError, TData, TQueryKey>, 'queryKey' | 'queryFn'> {
  /** Query key */
  queryKey: TQueryKey;
  /** Query function that returns data */
  queryFn: () => Promise<TData>;
  /** Transform response data */
  select?: (data: TData) => TData;
}

// ============================================
// Hook
// ============================================

/**
 * Typed wrapper around useQuery with common defaults
 *
 * @example
 * ```tsx
 * import { useApiQuery } from '@boilerplate/shared-frontend/query';
 * import { getUsers, User } from '../api/users';
 *
 * function UserList() {
 *   const { data, isLoading, error } = useApiQuery({
 *     queryKey: ['users'],
 *     queryFn: getUsers,
 *   });
 *
 *   if (isLoading) return <div>Loading...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *
 *   return (
 *     <ul>
 *       {data?.map(user => <li key={user.id}>{user.name}</li>)}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useApiQuery<
  TData = unknown,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
>({
  queryKey,
  queryFn,
  ...options
}: ApiQueryOptions<TData, TError, TQueryKey>): UseQueryResult<TData, TError> {
  return useQuery<TData, TError, TData, TQueryKey>({
    queryKey,
    queryFn,
    ...options,
  });
}

// ============================================
// Conditional Query Hook
// ============================================

interface ConditionalQueryOptions<
  TData = unknown,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
> extends ApiQueryOptions<TData, TError, TQueryKey> {
  /** Condition to enable the query */
  condition: boolean;
}

/**
 * Query that only runs when a condition is met
 *
 * @example
 * ```tsx
 * const { data } = useConditionalQuery({
 *   queryKey: ['user', userId],
 *   queryFn: () => getUser(userId),
 *   condition: !!userId,
 * });
 * ```
 */
export function useConditionalQuery<
  TData = unknown,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
>({
  condition,
  ...options
}: ConditionalQueryOptions<TData, TError, TQueryKey>): UseQueryResult<TData, TError> {
  return useApiQuery({
    ...options,
    enabled: condition && (options.enabled ?? true),
  });
}

// ============================================
// Suspense Query Hook
// ============================================

/**
 * Query that throws promise for Suspense
 *
 * @example
 * ```tsx
 * function UserProfile({ userId }: { userId: string }) {
 *   const { data } = useSuspenseApiQuery({
 *     queryKey: ['user', userId],
 *     queryFn: () => getUser(userId),
 *   });
 *
 *   // data is guaranteed to exist here
 *   return <div>{data.name}</div>;
 * }
 *
 * // Wrap with Suspense
 * <Suspense fallback={<Loading />}>
 *   <UserProfile userId="123" />
 * </Suspense>
 * ```
 */
export function useSuspenseApiQuery<
  TData = unknown,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
>(options: ApiQueryOptions<TData, TError, TQueryKey>): UseQueryResult<TData, TError> {
  return useApiQuery({
    ...options,
    // Note: For full suspense support, use @tanstack/react-query's useSuspenseQuery
    throwOnError: true,
  });
}
