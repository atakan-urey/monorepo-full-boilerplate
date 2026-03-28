'use client';

import {
  useInfiniteQuery,
  UseInfiniteQueryOptions,
  UseInfiniteQueryResult,
  QueryKey,
  InfiniteData,
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

// ============================================
// Types
// ============================================

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface PaginatedQueryParams {
  page: number;
  limit: number;
}

export interface PaginatedQueryOptions<
  TData,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
> extends Omit<
  UseInfiniteQueryOptions<
    PaginatedResponse<TData>,
    TError,
    InfiniteData<PaginatedResponse<TData>>,
    TQueryKey,
    number
  >,
  'queryKey' | 'queryFn' | 'getNextPageParam' | 'initialPageParam'
> {
  queryKey: TQueryKey;
  queryFn: (params: PaginatedQueryParams) => Promise<PaginatedResponse<TData>>;
  /** Items per page (default: 10) */
  limit?: number;
}

export interface UsePaginatedQueryResult<TData, TError = Error> extends Omit<
  UseInfiniteQueryResult<InfiniteData<PaginatedResponse<TData>>, TError>,
  'data'
> {
  /** Flattened data array */
  data: TData[];
  /** All pages data */
  pages: PaginatedResponse<TData>[];
  /** Total items count */
  total: number;
  /** Total pages count */
  totalPages: number;
  /** Current loaded pages count */
  loadedPages: number;
  /** Load more items */
  loadMore: () => void;
  /** Whether more items are available */
  hasMore: boolean;
  /** Whether currently loading more */
  isLoadingMore: boolean;
}

// ============================================
// Hook
// ============================================

/**
 * Infinite scroll / paginated query hook
 *
 * @example
 * ```tsx
 * import { usePaginatedQuery } from '@boilerplate/shared-frontend/query';
 *
 * function UserList() {
 *   const {
 *     data,
 *     isLoading,
 *     hasMore,
 *     loadMore,
 *     isLoadingMore,
 *   } = usePaginatedQuery({
 *     queryKey: ['users'],
 *     queryFn: ({ page, limit }) =>
 *       api.get(`/users?page=${page}&limit=${limit}`),
 *     limit: 20,
 *   });
 *
 *   return (
 *     <div>
 *       {data.map(user => <UserCard key={user.id} user={user} />)}
 *
 *       {hasMore && (
 *         <button onClick={loadMore} disabled={isLoadingMore}>
 *           {isLoadingMore ? 'Loading...' : 'Load More'}
 *         </button>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */
export function usePaginatedQuery<TData, TError = Error, TQueryKey extends QueryKey = QueryKey>({
  queryKey,
  queryFn,
  limit = 10,
  ...options
}: PaginatedQueryOptions<TData, TError, TQueryKey>): UsePaginatedQueryResult<TData, TError> {
  const query = useInfiniteQuery<
    PaginatedResponse<TData>,
    TError,
    InfiniteData<PaginatedResponse<TData>>,
    TQueryKey,
    number
  >({
    queryKey,
    queryFn: ({ pageParam }) => queryFn({ page: pageParam, limit }),
    getNextPageParam: (lastPage) => (lastPage.meta.hasMore ? lastPage.meta.page + 1 : undefined),
    initialPageParam: 1,
    ...options,
  });

  // Flatten all pages data
  const data = useMemo(() => {
    return query.data?.pages.flatMap((page) => page.data) ?? [];
  }, [query.data?.pages]);

  // Get meta information from last page
  const lastPage = query.data?.pages[query.data.pages.length - 1];
  const total = lastPage?.meta.total ?? 0;
  const totalPages = lastPage?.meta.totalPages ?? 0;
  const hasMore = lastPage?.meta.hasMore ?? false;
  const loadedPages = query.data?.pages.length ?? 0;

  const loadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      query.fetchNextPage();
    }
  }, [query]);

  return {
    ...query,
    data,
    pages: query.data?.pages ?? [],
    total,
    totalPages,
    loadedPages,
    loadMore,
    hasMore,
    isLoadingMore: query.isFetchingNextPage,
  };
}

// ============================================
// Cursor-based Pagination Hook
// ============================================

export interface CursorPaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CursorPaginatedQueryOptions<
  TData,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
> extends Omit<
  UseInfiniteQueryOptions<
    CursorPaginatedResponse<TData>,
    TError,
    InfiniteData<CursorPaginatedResponse<TData>>,
    TQueryKey,
    string | null
  >,
  'queryKey' | 'queryFn' | 'getNextPageParam' | 'initialPageParam'
> {
  queryKey: TQueryKey;
  queryFn: (cursor: string | null) => Promise<CursorPaginatedResponse<TData>>;
}

/**
 * Cursor-based infinite query hook
 *
 * @example
 * ```tsx
 * const { data, loadMore, hasMore } = useCursorPaginatedQuery({
 *   queryKey: ['messages'],
 *   queryFn: (cursor) => api.get(`/messages?cursor=${cursor}`),
 * });
 * ```
 */
export function useCursorPaginatedQuery<
  TData,
  TError = Error,
  TQueryKey extends QueryKey = QueryKey,
>({ queryKey, queryFn, ...options }: CursorPaginatedQueryOptions<TData, TError, TQueryKey>) {
  const query = useInfiniteQuery<
    CursorPaginatedResponse<TData>,
    TError,
    InfiniteData<CursorPaginatedResponse<TData>>,
    TQueryKey,
    string | null
  >({
    queryKey,
    queryFn: ({ pageParam }) => queryFn(pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: null,
    ...options,
  });

  const data = useMemo(() => {
    return query.data?.pages.flatMap((page) => page.data) ?? [];
  }, [query.data?.pages]);

  const loadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      query.fetchNextPage();
    }
  }, [query]);

  return {
    ...query,
    data,
    pages: query.data?.pages ?? [],
    loadMore,
    hasMore: query.hasNextPage ?? false,
    isLoadingMore: query.isFetchingNextPage,
  };
}
