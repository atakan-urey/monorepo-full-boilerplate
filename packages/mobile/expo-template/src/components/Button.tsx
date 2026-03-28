import { forwardRef } from 'react';
import {
  Pressable,
  Text,
  ActivityIndicator,
  type PressableProps,
  type ViewStyle,
  type TextStyle,
} from 'react-native';

const INDICATOR_COLOR_MAP: Record<string, string> = {
  primary: '#ffffff',
  secondary: '#1f2937', // gray-800 from tailwind config
  outline: '#374151', // gray-700 from tailwind config
  ghost: '#374151', // gray-700 from tailwind config
};

interface ButtonProps extends Omit<PressableProps, 'style'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  children: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const Button = forwardRef<React.ComponentRef<typeof Pressable>, ButtonProps>(
  (
    { variant = 'primary', size = 'md', isLoading, children, disabled, style, textStyle, ...props },
    ref,
  ) => {
    const baseClasses = 'items-center justify-center rounded-lg flex-row';

    const variantClasses = {
      primary: 'bg-primary-500',
      secondary: 'bg-gray-200',
      outline: 'border border-gray-300 bg-transparent',
      ghost: 'bg-transparent',
    };

    const sizeClasses = {
      sm: 'px-4 py-2',
      md: 'px-6 py-3',
      lg: 'px-8 py-4',
    };

    const textVariantClasses = {
      primary: 'text-white',
      secondary: 'text-gray-900',
      outline: 'text-gray-700',
      ghost: 'text-gray-700',
    };

    const textSizeClasses = {
      sm: 'text-sm',
      md: 'text-base',
      lg: 'text-lg',
    };

    return (
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={typeof children === 'string' ? children : undefined}
        accessibilityState={{ disabled: !!(disabled || isLoading) }}
        className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${
          disabled || isLoading ? 'opacity-50' : ''
        }`}
        disabled={disabled || isLoading}
        style={style}
        {...props}
      >
        {isLoading && (
          <ActivityIndicator
            size="small"
            color={INDICATOR_COLOR_MAP[variant] ?? '#374151'}
            className="mr-2"
          />
        )}
        <Text
          className={`font-semibold ${textVariantClasses[variant]} ${textSizeClasses[size]}`}
          style={textStyle}
        >
          {children}
        </Text>
      </Pressable>
    );
  },
);

Button.displayName = 'Button';

export { Button, type ButtonProps };
