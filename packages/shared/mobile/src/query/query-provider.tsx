import React, { useMemo } from 'react';
import {
  QueryClient,
  QueryClientProvider,
  QueryClientConfig,
  onlineManager,
  focusManager,
} from '@tanstack/react-query';
import { AppState, AppStateStatus, Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { createMobileQueryClient } from './query-client';

// ============================================
// Online Status Manager
// ============================================

/**
 * Setup online status listener using NetInfo
 * Call this once in your app initialization
 */
export function setupOnlineManager() {
  onlineManager.setEventListener((setOnline) => {
    return NetInfo.addEventListener((state) => {
      setOnline(!!state.isConnected);
    });
  });
}

// ============================================
// Focus Manager
// ============================================

/**
 * Setup focus manager for React Native
 * Refetches queries when app comes to foreground
 * Call this once in your app initialization
 */
export function setupFocusManager() {
  const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    if (Platform.OS !== 'web') {
      focusManager.setFocused(status === 'active');
    }
  });

  return () => {
    subscription.remove();
  };
}

// ============================================
// Query Provider Component
// ============================================

interface MobileQueryProviderProps {
  children: React.ReactNode;
  /** Custom QueryClient instance */
  client?: QueryClient;
  /** Custom QueryClient configuration (ignored if client is provided) */
  config?: QueryClientConfig;
  /** Setup online manager (default: true) */
  setupOnline?: boolean;
  /** Setup focus manager (default: true) */
  setupFocus?: boolean;
}

/**
 * Pre-configured QueryClientProvider for React Native
 *
 * @example
 * ```tsx
 * import { MobileQueryProvider } from '@boilerplate/shared-mobile/query';
 *
 * function App() {
 *   return (
 *     <MobileQueryProvider>
 *       <Navigation />
 *     </MobileQueryProvider>
 *   );
 * }
 *
 * // With custom config
 * <MobileQueryProvider config={{ defaultOptions: { queries: { staleTime: 60000 } } }}>
 *   <Navigation />
 * </MobileQueryProvider>
 * ```
 */
export function MobileQueryProvider({
  children,
  client,
  config,
  setupOnline = true,
  setupFocus = true,
}: MobileQueryProviderProps) {
  const queryClient = useMemo(() => {
    if (client) return client;
    return createMobileQueryClient(config);
  }, [client, config]);

  // Setup online manager
  React.useEffect(() => {
    if (setupOnline) {
      setupOnlineManager();
    }
  }, [setupOnline]);

  // Setup focus manager
  React.useEffect(() => {
    if (setupFocus) {
      return setupFocusManager();
    }
    return undefined;
  }, [setupFocus]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
