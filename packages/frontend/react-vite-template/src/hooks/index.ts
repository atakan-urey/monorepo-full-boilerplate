// Re-export hooks from shared package
export {
  useLocalStorage,
  useDebounce,
  useDebouncedCallback,
  useThrottledCallback,
  useMediaQuery,
  useIsMobile,
  useIsTablet,
  useIsDesktop,
  usePrefersDarkMode,
  usePrefersReducedMotion,
  useOnClickOutside,
  useCopyToClipboard,
  useCopyToClipboardWithTimeout,
  useTheme,
} from '@boilerplate/shared-frontend';

// Export custom hooks
export { useAuth } from '@/contexts/auth-context';
