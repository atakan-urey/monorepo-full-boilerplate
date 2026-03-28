import { create } from 'zustand';
import { Appearance, type ColorSchemeName } from 'react-native';
import type { ThemeMode, ResolvedTheme } from '@boilerplate/types';
import { secureStorage } from '../storage/secure-storage';
import { STORAGE_KEYS } from '../storage/storage-keys';

export interface ThemeState {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  _hydrated: boolean;
}

export interface ThemeActions {
  hydrate: () => Promise<void>;
  setMode: (mode: ThemeMode) => Promise<void>;
  _onSystemChange: (colorScheme: ColorSchemeName) => void;
}

export type ThemeStore = ThemeState & ThemeActions;

function resolveTheme(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined,
): ResolvedTheme {
  if (mode === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }
  return mode;
}

const DEFAULT_THEME_STATE: ThemeState = {
  mode: 'system',
  resolvedTheme: 'light',
  isDark: false,
  _hydrated: false,
};

// Track appearance listener to prevent duplicate subscriptions
let appearanceSubscription: { remove: () => void } | null = null;

export const useThemeStore = create<ThemeStore>((set, get) => ({
  ...DEFAULT_THEME_STATE,

  hydrate: async () => {
    try {
      const savedMode = await secureStorage.get<ThemeMode>(STORAGE_KEYS.THEME_MODE);
      const mode: ThemeMode = savedMode ?? 'system';
      const systemScheme = Appearance.getColorScheme();
      const resolved = resolveTheme(mode, systemScheme);

      set({
        mode,
        resolvedTheme: resolved,
        isDark: resolved === 'dark',
        _hydrated: true,
      });

      // Subscribe to system appearance changes (only once)
      if (!appearanceSubscription) {
        appearanceSubscription = Appearance.addChangeListener(({ colorScheme }) => {
          get()._onSystemChange(colorScheme);
        });
      }
    } catch {
      set({ _hydrated: true });
    }
  },

  setMode: async (mode: ThemeMode) => {
    await secureStorage.set(STORAGE_KEYS.THEME_MODE, mode);

    const systemScheme = Appearance.getColorScheme();
    const resolved = resolveTheme(mode, systemScheme);

    set({
      mode,
      resolvedTheme: resolved,
      isDark: resolved === 'dark',
    });
  },

  _onSystemChange: (colorScheme: ColorSchemeName) => {
    const { mode } = get();
    if (mode !== 'system') return;

    const resolved = resolveTheme('system', colorScheme);
    set({
      resolvedTheme: resolved,
      isDark: resolved === 'dark',
    });
  },
}));
