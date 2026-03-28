import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { ThemeProvider, useTheme, lightColors, darkColors } from '../contexts/theme-context';

// Mock matchMedia
const createMatchMedia = (matches: boolean) => {
  return vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
};

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
    window.matchMedia = createMatchMedia(false);
  });

  describe('initialization', () => {
    it('should use system theme by default', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
      });

      expect(result.current.themeMode).toBe('system');
    });

    it('should use defaultMode when provided', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="dark">{children}</ThemeProvider>,
      });

      expect(result.current.themeMode).toBe('dark');
    });

    it('should use stored theme from localStorage', () => {
      localStorage.setItem('app-theme-mode', 'dark');

      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
      });

      expect(result.current.themeMode).toBe('dark');
    });

    it('should use custom storageKey', () => {
      localStorage.setItem('custom-theme', 'light');

      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => (
          <ThemeProvider storageKey="custom-theme">{children}</ThemeProvider>
        ),
      });

      expect(result.current.themeMode).toBe('light');
    });
  });

  describe('theme resolution', () => {
    it('should resolve to light when themeMode is light', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="light">{children}</ThemeProvider>,
      });

      expect(result.current.theme.mode).toBe('light');
      expect(result.current.isDark).toBe(false);
    });

    it('should resolve to dark when themeMode is dark', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="dark">{children}</ThemeProvider>,
      });

      expect(result.current.theme.mode).toBe('dark');
      expect(result.current.isDark).toBe(true);
    });

    it('should resolve system theme based on prefers-color-scheme (light)', () => {
      window.matchMedia = createMatchMedia(false); // prefers light

      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="system">{children}</ThemeProvider>,
      });

      expect(result.current.theme.mode).toBe('light');
    });

    it('should resolve system theme based on prefers-color-scheme (dark)', () => {
      window.matchMedia = createMatchMedia(true); // prefers dark

      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="system">{children}</ThemeProvider>,
      });

      expect(result.current.theme.mode).toBe('dark');
    });
  });

  describe('setThemeMode', () => {
    it('should change theme mode', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="light">{children}</ThemeProvider>,
      });

      act(() => {
        result.current.setThemeMode('dark');
      });

      expect(result.current.themeMode).toBe('dark');
      expect(result.current.isDark).toBe(true);
    });

    it('should persist theme to localStorage', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
      });

      act(() => {
        result.current.setThemeMode('dark');
      });

      expect(localStorage.getItem('app-theme-mode')).toBe('dark');
    });

    it('should use custom storageKey when persisting', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider storageKey="my-theme">{children}</ThemeProvider>,
      });

      act(() => {
        result.current.setThemeMode('light');
      });

      expect(localStorage.getItem('my-theme')).toBe('light');
    });
  });

  describe('colors', () => {
    it('should provide light colors when theme is light', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="light">{children}</ThemeProvider>,
      });

      expect(result.current.colors).toEqual(lightColors);
      expect(result.current.theme.colors).toEqual(lightColors);
    });

    it('should provide dark colors when theme is dark', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="dark">{children}</ThemeProvider>,
      });

      expect(result.current.colors).toEqual(darkColors);
      expect(result.current.theme.colors).toEqual(darkColors);
    });

    it('should update colors when theme changes', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="light">{children}</ThemeProvider>,
      });

      expect(result.current.colors).toEqual(lightColors);

      act(() => {
        result.current.setThemeMode('dark');
      });

      expect(result.current.colors).toEqual(darkColors);
    });
  });

  describe('system theme change listener', () => {
    it('should update theme when system preference changes', () => {
      let changeHandler: ((e: MediaQueryListEvent) => void) | null = null;

      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false, // Start with light
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn((event: string, handler: (e: MediaQueryListEvent) => void) => {
          if (event === 'change') {
            changeHandler = handler;
          }
        }),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="system">{children}</ThemeProvider>,
      });

      expect(result.current.theme.mode).toBe('light');

      // Simulate system theme change to dark
      act(() => {
        if (changeHandler) {
          changeHandler({ matches: true } as MediaQueryListEvent);
        }
      });

      expect(result.current.theme.mode).toBe('dark');
      expect(result.current.isDark).toBe(true);
    });
  });

  describe('DOM class management', () => {
    it('should add light class to document when theme is light', () => {
      renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="light">{children}</ThemeProvider>,
      });

      expect(document.documentElement.classList.contains('light')).toBe(true);
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('should add dark class to document when theme is dark', () => {
      renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="dark">{children}</ThemeProvider>,
      });

      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.classList.contains('light')).toBe(false);
    });

    it('should switch classes when theme changes', () => {
      const { result } = renderHook(() => useTheme(), {
        wrapper: ({ children }) => <ThemeProvider defaultMode="light">{children}</ThemeProvider>,
      });

      expect(document.documentElement.classList.contains('light')).toBe(true);

      act(() => {
        result.current.setThemeMode('dark');
      });

      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.classList.contains('light')).toBe(false);
    });
  });
});

describe('useTheme', () => {
  it('should throw error when used outside ThemeProvider', () => {
    expect(() => {
      renderHook(() => useTheme());
    }).toThrow('useTheme must be used within a ThemeProvider');
  });
});

describe('Theme Colors', () => {
  it('lightColors should have all required color properties', () => {
    const requiredColors = [
      'primary',
      'primaryForeground',
      'secondary',
      'secondaryForeground',
      'background',
      'foreground',
      'card',
      'cardForeground',
      'muted',
      'mutedForeground',
      'border',
      'input',
      'ring',
      'destructive',
      'destructiveForeground',
      'success',
      'successForeground',
      'warning',
      'warningForeground',
    ];

    requiredColors.forEach((color) => {
      expect(lightColors).toHaveProperty(color);
      expect(typeof lightColors[color as keyof typeof lightColors]).toBe('string');
    });
  });

  it('darkColors should have all required color properties', () => {
    const requiredColors = [
      'primary',
      'primaryForeground',
      'secondary',
      'secondaryForeground',
      'background',
      'foreground',
      'card',
      'cardForeground',
      'muted',
      'mutedForeground',
      'border',
      'input',
      'ring',
      'destructive',
      'destructiveForeground',
      'success',
      'successForeground',
      'warning',
      'warningForeground',
    ];

    requiredColors.forEach((color) => {
      expect(darkColors).toHaveProperty(color);
      expect(typeof darkColors[color as keyof typeof darkColors]).toBe('string');
    });
  });

  it('light and dark colors should be different for key properties', () => {
    expect(lightColors.background).not.toBe(darkColors.background);
    expect(lightColors.foreground).not.toBe(darkColors.foreground);
    expect(lightColors.card).not.toBe(darkColors.card);
  });
});
