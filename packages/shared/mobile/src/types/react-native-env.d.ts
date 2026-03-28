/**
 * Type declarations to fix React Native compatibility issues with @types/react
 *
 * This file addresses the common "cannot be used as a JSX component" errors
 * that occur when using libraries like react-native-reanimated and react-hook-form
 * with stricter @types/react versions.
 *
 * The issue is that @types/react expects Component to have a `refs` property,
 * but the React Native versions of React don't include this.
 *
 * References:
 * - https://github.com/DefinitelyTyped/DefinitelyTyped/issues/65135
 * - https://github.com/software-mansion/react-native-reanimated/issues/4905
 */

import type { JSXElementConstructor, ReactElement, ReactNode } from 'react';

declare global {
  namespace JSX {
    // Allow ReactElement to be used as JSX
    type Element = ReactElement<unknown, string | JSXElementConstructor<unknown>>;
    // Allow any valid ReactNode as children
    type ElementChildrenAttribute = { children?: ReactNode };
  }
}

declare module 'react' {
  // Fix Component to include refs property for class component compatibility
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Component<P = {}, S = {}, SS = unknown> {
    refs: { [key: string]: React.ReactInstance };
  }

  // Make ReactElement compatible with ReactNode
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ReactElement<
    P = unknown,
    T extends string | JSXElementConstructor<unknown> = string | JSXElementConstructor<unknown>,
  > {
    children?: ReactNode | undefined;
  }
}

// Fix for react-native-reanimated Animated.View
declare module 'react-native-reanimated' {
  import type { ComponentClass } from 'react';
  import type { ViewProps } from 'react-native';
  import type { AnimateProps } from 'react-native-reanimated';

  namespace Animated {
    export const View: ComponentClass<AnimateProps<ViewProps>>;
  }
}

export {};
