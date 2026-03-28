/**
 * Type fixes for React Native / Expo library compatibility issues
 *
 * These declarations fix the "cannot be used as JSX component" error
 * that occurs due to React type version mismatches between @types/react
 * and third-party libraries (expo-router, react-native-safe-area-context, @expo/vector-icons)
 *
 * @see https://github.com/expo/expo/issues/21898
 * @see https://github.com/DefinitelyTyped/DefinitelyTyped/discussions/62688
 */

import type { ComponentType, ComponentProps } from 'react';

declare module 'expo-router' {
  import type { ParamListBase } from '@react-navigation/native';
  import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

  export interface StackProps {
    screenOptions?: NativeStackNavigationOptions;
    children?: React.ReactNode;
  }

  export const Stack: ComponentType<StackProps> & {
    Screen: ComponentType<{
      name?: string;
      options?: NativeStackNavigationOptions;
    }>;
  };
}

declare module 'react-native-safe-area-context' {
  import type { ViewProps } from 'react-native';

  export interface SafeAreaViewProps extends ViewProps {
    children?: React.ReactNode;
    edges?: Array<'top' | 'right' | 'bottom' | 'left'>;
    mode?: 'padding' | 'margin';
  }

  export const SafeAreaView: ComponentType<SafeAreaViewProps>;
  export const SafeAreaProvider: ComponentType<{ children?: React.ReactNode }>;
  export function useSafeAreaInsets(): {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

declare module '@expo/vector-icons' {
  import type { TextStyle, ViewStyle } from 'react-native';

  export interface IconProps {
    name: string;
    size?: number;
    color?: string;
    style?: TextStyle | ViewStyle;
  }

  type IconComponent = ComponentType<IconProps>;

  export const Ionicons: IconComponent;
  export const MaterialIcons: IconComponent;
  export const FontAwesome: IconComponent;
  export const Feather: IconComponent;
  export const AntDesign: IconComponent;
  export const Entypo: IconComponent;
  export const EvilIcons: IconComponent;
  export const Fontisto: IconComponent;
  export const Foundation: IconComponent;
  export const MaterialCommunityIcons: IconComponent;
  export const Octicons: IconComponent;
  export const SimpleLineIcons: IconComponent;
  export const Zocial: IconComponent;
}
