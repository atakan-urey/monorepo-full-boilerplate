import createCache from '@emotion/cache';
import type { EmotionCache } from '@emotion/cache';

import type { Direction } from '@boilerplate/types';

/**
 * Creates an Emotion cache configured for RTL support when direction is 'rtl'.
 * Requires `stylis-plugin-rtl` as optional peer dependency.
 *
 * @example
 * ```tsx
 * const cache = await createEmotionCacheWithRtl(settings.direction);
 * <CacheProvider value={cache}>
 *   <ThemeProvider theme={theme}>
 *     {children}
 *   </ThemeProvider>
 * </CacheProvider>
 * ```
 */
export async function createEmotionCacheWithRtl(
  direction: Direction,
  key = 'mui',
): Promise<EmotionCache> {
  if (direction === 'rtl') {
    try {
      const rtlPlugin = await import('stylis-plugin-rtl');
      const plugin = rtlPlugin.default || rtlPlugin;

      return createCache({
        key: `${key}-rtl`,
        prepend: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        stylisPlugins: [plugin as any],
      });
    } catch {
      // stylis-plugin-rtl not installed, fall back to LTR cache
      return createCache({ key, prepend: true });
    }
  }

  return createCache({ key, prepend: true });
}

/**
 * Synchronous version for when stylis-plugin-rtl is already imported.
 */
export function createEmotionCacheSync(
  direction: Direction,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rtlPlugin?: any,
  key = 'mui',
): EmotionCache {
  if (direction === 'rtl' && rtlPlugin) {
    return createCache({
      key: `${key}-rtl`,
      prepend: true,
      stylisPlugins: [rtlPlugin],
    });
  }

  return createCache({ key, prepend: true });
}
