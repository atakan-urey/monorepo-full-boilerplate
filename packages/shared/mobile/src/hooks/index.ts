export {
  useInfiniteList,
  type UseInfiniteListOptions,
  type UseInfiniteListResult,
} from './use-infinite-list';

export {
  useDeepLinking,
  type DeepLinkRoute,
  type UseDeepLinkingOptions,
  type UseDeepLinkingResult,
} from './use-deep-linking';

export {
  useVersionCheck,
  type VersionInfo,
  type UseVersionCheckOptions,
  type UseVersionCheckResult,
} from './use-version-check';

// Re-export query hooks for convenience
export { useFocusRefetch, useAppStateRefetch } from '../query/hooks';
export type { UseFocusRefetchOptions, UseAppStateRefetchOptions } from '../query/hooks';
