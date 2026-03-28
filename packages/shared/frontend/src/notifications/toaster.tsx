'use client';

import * as React from 'react';
import { Toaster as SonnerToaster, ToasterProps as SonnerToasterProps } from 'sonner';

// ============================================
// Types
// ============================================

export interface ToasterProps extends SonnerToasterProps {
  /** Enable rich colors (default: true) */
  richColors?: boolean;
  /** Close button on hover (default: true) */
  closeButton?: boolean;
}

// ============================================
// Toaster Component
// ============================================

/**
 * Pre-configured Sonner Toaster component
 *
 * @example
 * ```tsx
 * import { Toaster } from '@boilerplate/shared-frontend/notifications';
 *
 * // In your root layout/app
 * function App() {
 *   return (
 *     <>
 *       <YourApp />
 *       <Toaster />
 *     </>
 *   );
 * }
 *
 * // With custom position
 * <Toaster position="top-center" />
 *
 * // With theme
 * <Toaster theme="dark" />
 * ```
 */
export function Toaster({
  richColors = true,
  closeButton = true,
  position = 'bottom-right',
  duration = 4000,
  ...props
}: ToasterProps) {
  return (
    <SonnerToaster
      richColors={richColors}
      closeButton={closeButton}
      position={position}
      duration={duration}
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
        },
      }}
      {...props}
    />
  );
}

// ============================================
// Themed Toaster
// ============================================

interface ThemedToasterProps extends Omit<ToasterProps, 'theme'> {
  /** Force a specific theme, otherwise uses system preference */
  forcedTheme?: 'light' | 'dark';
}

/**
 * Toaster that automatically syncs with system/app theme
 *
 * @example
 * ```tsx
 * import { ThemedToaster } from '@boilerplate/shared-frontend/notifications';
 *
 * function App() {
 *   return (
 *     <>
 *       <YourApp />
 *       <ThemedToaster />
 *     </>
 *   );
 * }
 * ```
 */
export function ThemedToaster({ forcedTheme, ...props }: ThemedToasterProps) {
  const [theme, setTheme] = React.useState<'light' | 'dark' | 'system'>('system');

  React.useEffect(() => {
    if (forcedTheme) {
      setTheme(forcedTheme);
      return;
    }

    // Check for dark mode preference
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? 'dark' : 'light');
    };

    // Set initial theme
    setTheme(mediaQuery.matches ? 'dark' : 'light');

    // Listen for changes
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [forcedTheme]);

  return <Toaster theme={theme} {...props} />;
}
