'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider, QueryClientConfig } from '@tanstack/react-query';
import { createQueryClient } from './query-client';

// ============================================
// Query Provider Component
// ============================================

interface QueryProviderProps {
  children: React.ReactNode;
  /** Custom QueryClient instance */
  client?: QueryClient;
  /** Custom QueryClient configuration (ignored if client is provided) */
  config?: QueryClientConfig;
}

/**
 * Pre-configured QueryClientProvider
 *
 * @example
 * ```tsx
 * import { QueryProvider } from '@boilerplate/shared-frontend/query';
 *
 * function App() {
 *   return (
 *     <QueryProvider>
 *       <YourApp />
 *     </QueryProvider>
 *   );
 * }
 *
 * // With custom config
 * <QueryProvider config={{ defaultOptions: { queries: { staleTime: 60000 } } }}>
 *   <YourApp />
 * </QueryProvider>
 * ```
 */
export function QueryProvider({ children, client, config }: QueryProviderProps) {
  const queryClient = React.useMemo(() => {
    if (client) return client;
    return createQueryClient(config);
  }, [client, config]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

// ============================================
// Query Devtools Wrapper (optional)
// ============================================

interface DevtoolsWrapperProps {
  children: React.ReactNode;
  /** Enable devtools (default: only in development) */
  enabled?: boolean;
  /** Initial open state */
  initialIsOpen?: boolean;
  /** Button position */
  position?: 'top' | 'bottom' | 'left' | 'right';
}

/**
 * Wrapper component that conditionally loads React Query Devtools
 * Only loads in development by default
 *
 * @example
 * ```tsx
 * import { QueryProvider, DevtoolsWrapper } from '@boilerplate/shared-frontend/query';
 *
 * function App() {
 *   return (
 *     <QueryProvider>
 *       <DevtoolsWrapper>
 *         <YourApp />
 *       </DevtoolsWrapper>
 *     </QueryProvider>
 *   );
 * }
 * ```
 */
export function DevtoolsWrapper({
  children,
  enabled = process.env['NODE_ENV'] === 'development',
  initialIsOpen = false,
  position = 'bottom',
}: DevtoolsWrapperProps) {
  const [DevtoolsComponent, setDevtoolsComponent] = React.useState<React.ReactElement | null>(null);

  React.useEffect(() => {
    if (enabled) {
      import('@tanstack/react-query-devtools').then((module) => {
        const { ReactQueryDevtools } = module;
        setDevtoolsComponent(
          <ReactQueryDevtools initialIsOpen={initialIsOpen} position={position} />,
        );
      });
    }
  }, [enabled, initialIsOpen, position]);

  return (
    <>
      {children}
      {DevtoolsComponent}
    </>
  );
}
