import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';

// ============================================
// Types
// ============================================

export interface UseInfiniteListOptions<T> {
  /** Query key for React Query cache */
  queryKey: QueryKey;
  /** Fetch function that receives page, limit, and optional search */
  fetchFn: (params: {
    page: number;
    limit: number;
    search?: string;
  }) => Promise<{ data: T[]; total: number }>;
  /** Items per page (default: 20) */
  limit?: number;
  /** Search debounce delay in ms (default: 500) */
  searchDebounce?: number;
  /** Key to deduplicate items by (default: 'id') */
  deduplicateBy?: keyof T | ((item: T) => string);
  /** Enable/disable the query (default: true) */
  enabled?: boolean;
  /** Initial search query string */
  initialSearch?: string;
}

export interface UseInfiniteListResult<T> {
  /** Flattened and deduplicated data from all pages */
  data: T[];
  /** Total number of items on the server */
  total: number;
  /** True during initial load */
  isLoading: boolean;
  /** True during pull-to-refresh */
  isRefreshing: boolean;
  /** True while loading the next page */
  isLoadingMore: boolean;
  /** True if there are more pages to load */
  hasMore: boolean;
  /** Current search query (not debounced) */
  searchQuery: string;
  /** Update search query (triggers debounced refetch) */
  setSearchQuery: (query: string) => void;
  /** Pull-to-refresh handler */
  onRefresh: () => void;
  /** Load next page handler (for onEndReached) */
  onLoadMore: () => void;
  /** Error object if the query failed */
  error: Error | null;
  /** Current page number */
  page: number;
}

// ============================================
// Helpers
// ============================================

function deduplicateItems<T>(items: T[], by: keyof T | ((item: T) => string)): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = typeof by === 'function' ? by(item) : String(item[by]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ============================================
// Hook
// ============================================

/**
 * Infinite scroll list hook with debounced search and deduplication.
 *
 * Wraps TanStack `useInfiniteQuery` for mobile FlatList use cases:
 * pull-to-refresh, load-more, search with debounce, and item deduplication.
 *
 * @example
 * ```tsx
 * import { useInfiniteList } from '@boilerplate/shared-mobile/hooks';
 *
 * function UserListScreen() {
 *   const list = useInfiniteList<User>({
 *     queryKey: ['users'],
 *     fetchFn: ({ page, limit, search }) =>
 *       api.getUsers({ page, limit, search }).then(res => ({
 *         data: res.data ?? [],
 *         total: res.pagination.total,
 *       })),
 *     limit: 20,
 *   });
 *
 *   return (
 *     <FlatList
 *       data={list.data}
 *       renderItem={({ item }) => <UserCard user={item} />}
 *       onEndReached={list.onLoadMore}
 *       onEndReachedThreshold={0.5}
 *       refreshing={list.isRefreshing}
 *       onRefresh={list.onRefresh}
 *       ListFooterComponent={list.isLoadingMore ? <Spinner /> : null}
 *     />
 *   );
 * }
 * ```
 */
export function useInfiniteList<T>(options: UseInfiniteListOptions<T>): UseInfiniteListResult<T> {
  const {
    queryKey,
    fetchFn,
    limit = 20,
    searchDebounce = 500,
    deduplicateBy = 'id' as keyof T,
    enabled = true,
    initialSearch = '',
  } = options;

  // Search state
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refreshing flag
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Debounce search input
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, searchDebounce);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery, searchDebounce]);

  // Build query key that includes search for automatic reset
  const fullQueryKey = useMemo(
    () => [...(Array.isArray(queryKey) ? queryKey : [queryKey]), { search: debouncedSearch }],
    [queryKey, debouncedSearch],
  );

  const {
    data: queryData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: fullQueryKey,
    queryFn: ({ pageParam }) =>
      fetchFn({
        page: pageParam as number,
        limit,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loadedCount = allPages.reduce((sum, p) => sum + p.data.length, 0);
      if (loadedCount >= lastPage.total) return undefined;
      return allPages.length + 1;
    },
    enabled,
  });

  // Flatten and deduplicate all pages
  const { data, total, page } = useMemo(() => {
    if (!queryData?.pages?.length) {
      return { data: [] as T[], total: 0, page: 1 };
    }

    const allItems = queryData.pages.flatMap((p) => p.data);
    const deduplicated = deduplicateItems(allItems, deduplicateBy);
    const lastPage = queryData.pages[queryData.pages.length - 1];

    return {
      data: deduplicated,
      total: lastPage ? lastPage.total : 0,
      page: queryData.pages.length,
    };
  }, [queryData, deduplicateBy]);

  const hasMore = total > data.length;

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    refetch().finally(() => {
      setIsRefreshing(false);
    });
  }, [refetch]);

  // Load more handler (for onEndReached)
  const onLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isLoading) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, isLoading, fetchNextPage]);

  return {
    data,
    total,
    isLoading,
    isRefreshing,
    isLoadingMore: isFetchingNextPage,
    hasMore,
    searchQuery,
    setSearchQuery,
    onRefresh,
    onLoadMore,
    error: error as Error | null,
    page,
  };
}
