'use client';

import { useMemo } from 'react';

import { useTheme } from '../contexts/theme-context';
import { useSettings } from './useSettings';

/**
 * Returns the appropriate image variant based on current theme mode and skin.
 * Useful for logos, illustrations, and background images that differ between light/dark modes.
 *
 * @param imgLight - Image path for light mode
 * @param imgDark - Image path for dark mode
 * @param imgLightBordered - Optional image for light mode with bordered skin
 * @param imgDarkBordered - Optional image for dark mode with bordered skin
 *
 * @example
 * const logo = useImageVariant('/logo-light.svg', '/logo-dark.svg');
 * return <img src={logo} alt="Logo" />;
 */
export function useImageVariant(
  imgLight: string,
  imgDark: string,
  imgLightBordered?: string,
  imgDarkBordered?: string,
): string {
  const { isDark } = useTheme();

  // Settings context is optional — if not provided, skip skin check
  let skin: string | undefined;
  try {
    const { settings } = useSettings();
    skin = settings.skin;
  } catch {
    // No SettingsProvider in tree — proceed without skin
  }

  return useMemo(() => {
    const isBordered = skin === 'bordered';

    if (isBordered && imgLightBordered && imgDarkBordered) {
      return isDark ? imgDarkBordered : imgLightBordered;
    }

    return isDark ? imgDark : imgLight;
  }, [isDark, skin, imgLight, imgDark, imgLightBordered, imgDarkBordered]);
}
