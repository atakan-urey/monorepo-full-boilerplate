'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

import type {
  ThemeMode,
  ResolvedTheme,
  ThemeColors,
  Theme,
  ThemeContextType,
  ThemePersistence,
} from '@boilerplate/types';

import { useObjectCookie } from '../hooks/useObjectCookie';

export interface ThemeProviderProps {
  children: React.ReactNode;
  defaultMode?: ThemeMode;
  /**
   * How to persist the theme mode.
   * - 'localStorage': Client-only storage (default, suitable for CSR/Vite apps)
   * - 'cookie': Cookie-based storage (required for SSR to prevent FOWT)
   */
  persistence?: ThemePersistence;
  /** Cookie/storage key name */
  storageKey?: string;
  /**
   * Server-resolved mode. Pass this from your SSR server component
   * to avoid hydration mismatch. Only used with persistence='cookie'.
   */
  serverMode?: ResolvedTheme;
}

const lightColors: ThemeColors = {
  primary: 'hsl(221.2 83.2% 53.3%)',
  primaryForeground: 'hsl(210 40% 98%)',
  secondary: 'hsl(210 40% 96.1%)',
  secondaryForeground: 'hsl(222.2 47.4% 11.2%)',
  background: 'hsl(0 0% 100%)',
  foreground: 'hsl(222.2 84% 4.9%)',
  card: 'hsl(0 0% 100%)',
  cardForeground: 'hsl(222.2 84% 4.9%)',
  muted: 'hsl(210 40% 96.1%)',
  mutedForeground: 'hsl(215.4 16.3% 46.9%)',
  border: 'hsl(214.3 31.8% 91.4%)',
  input: 'hsl(214.3 31.8% 91.4%)',
  ring: 'hsl(221.2 83.2% 53.3%)',
  destructive: 'hsl(0 84.2% 60.2%)',
  destructiveForeground: 'hsl(210 40% 98%)',
  success: 'hsl(142.1 76.2% 36.3%)',
  successForeground: 'hsl(355.7 100% 97.3%)',
  warning: 'hsl(45.4 93.4% 47.5%)',
  warningForeground: 'hsl(0 0% 0%)',
};

const darkColors: ThemeColors = {
  primary: 'hsl(217.2 91.2% 59.8%)',
  primaryForeground: 'hsl(222.2 47.4% 11.2%)',
  secondary: 'hsl(217.2 32.6% 17.5%)',
  secondaryForeground: 'hsl(210 40% 98%)',
  background: 'hsl(222.2 84% 4.9%)',
  foreground: 'hsl(210 40% 98%)',
  card: 'hsl(222.2 84% 4.9%)',
  cardForeground: 'hsl(210 40% 98%)',
  muted: 'hsl(217.2 32.6% 17.5%)',
  mutedForeground: 'hsl(215 20.2% 65.1%)',
  border: 'hsl(217.2 32.6% 17.5%)',
  input: 'hsl(217.2 32.6% 17.5%)',
  ring: 'hsl(224.3 76.3% 48%)',
  destructive: 'hsl(0 62.8% 30.6%)',
  destructiveForeground: 'hsl(210 40% 98%)',
  success: 'hsl(142.1 70.6% 45.3%)',
  successForeground: 'hsl(144.9 80.4% 10%)',
  warning: 'hsl(48 96% 53%)',
  warningForeground: 'hsl(0 0% 0%)',
};

const ThemeContext = createContext<ThemeContextType | null>(null);

const THEME_KEY = 'app-theme-mode';

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({
  children,
  defaultMode = 'system',
  persistence = 'localStorage',
  storageKey = THEME_KEY,
  serverMode,
}: ThemeProviderProps) {
  // Cookie-based persistence (SSR-friendly)
  const [cookieMode, setCookieMode] = useObjectCookie<ThemeMode>(storageKey, defaultMode);

  // localStorage-based persistence (CSR)
  const [localMode, setLocalMode] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return defaultMode;
    return (localStorage.getItem(storageKey) as ThemeMode) || defaultMode;
  });

  const themeMode = persistence === 'cookie' ? cookieMode : localMode;

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      if (persistence === 'cookie') {
        setCookieMode(mode);
      } else {
        setLocalMode(mode);
        localStorage.setItem(storageKey, mode);
      }
    },
    [persistence, storageKey, setCookieMode],
  );

  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() => {
    // On SSR, use server-provided mode to avoid hydration mismatch
    if (typeof window === 'undefined') return serverMode || 'light';
    return getSystemTheme();
  });

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedMode: 'light' | 'dark' = useMemo(() => {
    if (themeMode === 'system') {
      return systemTheme;
    }
    return themeMode;
  }, [themeMode, systemTheme]);

  const theme: Theme = useMemo(
    () => ({
      mode: resolvedMode,
      colors: resolvedMode === 'dark' ? darkColors : lightColors,
    }),
    [resolvedMode],
  );

  // Apply theme class to document
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedMode);
  }, [resolvedMode]);

  const value = useMemo(
    () => ({
      theme,
      themeMode,
      setThemeMode,
      isDark: resolvedMode === 'dark',
      colors: theme.colors,
    }),
    [theme, themeMode, setThemeMode, resolvedMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export { ThemeContext, lightColors, darkColors };

// Re-export types for convenience
export type { ThemeMode, ThemeColors, Theme, ThemeContextType };
