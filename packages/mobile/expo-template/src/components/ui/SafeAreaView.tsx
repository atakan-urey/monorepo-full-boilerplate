/**
 * SafeAreaView wrapper that fixes TypeScript compatibility issues
 * with react-native-safe-area-context and newer @types/react versions
 */

import {
  SafeAreaView as RNSafeAreaView,
  type SafeAreaViewProps as RNSafeAreaViewProps,
} from 'react-native-safe-area-context';
import type React from 'react';
import type { ReactNode } from 'react';

interface SafeAreaViewProps extends Omit<RNSafeAreaViewProps, 'children'> {
  children?: ReactNode;
  className?: string;
}

/**
 * Type-safe SafeAreaView wrapper
 */
export function SafeAreaView({ children, ...props }: SafeAreaViewProps) {
  const Component = RNSafeAreaView as React.ComponentType<
    React.ComponentProps<typeof RNSafeAreaView>
  >;
  return <Component {...props}>{children}</Component>;
}
