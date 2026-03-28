/**
 * ListScreen Component
 *
 * Generic list screen template with search, empty state,
 * pull-to-refresh, and infinite scroll. Integrates with useInfiniteList hook.
 */

import React, { useCallback } from 'react';
import {
  View,
  FlatList,
  TextInput,
  Text,
  ActivityIndicator,
  StyleSheet,
  type ViewStyle,
  type ListRenderItem,
} from 'react-native';
import type { UseInfiniteListResult } from '../hooks/use-infinite-list';

export interface ListScreenProps<T> {
  /** Result from useInfiniteList hook */
  listResult: UseInfiniteListResult<T>;
  /** Render function for each item */
  renderItem: ListRenderItem<T>;
  /** Show search bar (default: true) */
  showSearch?: boolean;
  /** Search input placeholder */
  searchPlaceholder?: string;
  /** Icon component for empty state */
  EmptyIcon?: React.ComponentType;
  /** Empty state message */
  emptyMessage?: string;
  /** Empty state sub-message */
  emptySubMessage?: string;
  /** Skeleton component for loading state */
  LoadingSkeleton?: React.ComponentType;
  /** Number of skeleton items to show (default: 5) */
  skeletonCount?: number;
  /** Container style override */
  containerStyle?: ViewStyle;
  /** Key extractor (default: item.id) */
  keyExtractor?: (item: T, index: number) => string;
  /** FlatList onEndReachedThreshold (default: 0.5) */
  onEndReachedThreshold?: number;
}

/**
 * ListScreen - Generic list screen with search, empty state, and infinite scroll
 *
 * @example
 * ```tsx
 * import { useInfiniteList } from '@boilerplate/shared-mobile/hooks';
 * import { ListScreen } from '@boilerplate/shared-mobile/components';
 *
 * function UsersScreen() {
 *   const list = useInfiniteList<User>({
 *     queryKey: ['users'],
 *     fetchFn: ({ page, limit, search }) =>
 *       api.getUsers({ page, limit, search }),
 *   });
 *
 *   return (
 *     <ListScreen
 *       listResult={list}
 *       renderItem={({ item }) => <UserCard user={item} />}
 *       searchPlaceholder="Search users..."
 *       emptyMessage="No users found"
 *     />
 *   );
 * }
 * ```
 */
export function ListScreen<T>({
  listResult,
  renderItem,
  showSearch = true,
  searchPlaceholder = 'Search...',
  EmptyIcon,
  emptyMessage = 'No items found',
  emptySubMessage,
  LoadingSkeleton,
  skeletonCount = 5,
  containerStyle,
  keyExtractor,
  onEndReachedThreshold = 0.5,
}: ListScreenProps<T>) {
  const {
    data,
    isLoading,
    isRefreshing,
    isLoadingMore,
    searchQuery,
    setSearchQuery,
    onRefresh,
    onLoadMore,
  } = listResult;

  const defaultKeyExtractor = useCallback((item: T, index: number) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const id = (item as any)?.id;
    return id != null ? String(id) : String(index);
  }, []);

  // Loading skeleton
  if (isLoading && LoadingSkeleton) {
    return (
      <View style={[styles.container, containerStyle]}>
        {showSearch && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder={searchPlaceholder}
              editable={false}
            />
          </View>
        )}
        {Array.from({ length: skeletonCount }, (_, i) => (
          <LoadingSkeleton key={i} />
        ))}
      </View>
    );
  }

  // Empty state
  const renderEmptyComponent = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        {EmptyIcon && (
          <View style={styles.emptyIconContainer}>
            <EmptyIcon />
          </View>
        )}
        <Text style={styles.emptyMessage}>{emptyMessage}</Text>
        {emptySubMessage && <Text style={styles.emptySubMessage}>{emptySubMessage}</Text>}
      </View>
    );
  };

  // Footer loading indicator
  const renderFooter = () => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#6366F1" />
      </View>
    );
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {showSearch && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder={searchPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
      )}

      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor ?? defaultKeyExtractor}
        refreshing={isRefreshing}
        onRefresh={onRefresh}
        onEndReached={onLoadMore}
        onEndReachedThreshold={onEndReachedThreshold}
        ListEmptyComponent={renderEmptyComponent}
        ListFooterComponent={renderFooter}
        contentContainerStyle={data.length === 0 ? styles.emptyListContent : undefined}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyIconContainer: {
    marginBottom: 16,
  },
  emptyMessage: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  emptySubMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
});
