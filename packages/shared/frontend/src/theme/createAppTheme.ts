// MUI Imports
import type { ThemeOptions } from '@mui/material/styles';

// Theme Options Imports
import overrides from './overrides';
import colorSchemes from './colorSchemes';
import spacing from './spacing';
import shadows from './shadows';
import customShadows from './customShadows';
import typography from './typography';

export interface AppThemeOptions {
  /** Primary brand color. Default: '#7367F0' */
  primaryColor?: string;
  /** Theme skin variant. Default: 'default' */
  skin?: 'default' | 'bordered';
  /** Font family string. Default: system font stack */
  fontFamily?: string;
  /** Base border radius in px. Default: 6 */
  borderRadius?: number;
  /** Text direction. Default: 'ltr' */
  direction?: 'ltr' | 'rtl';
}

const DEFAULT_FONT_FAMILY =
  '"Public Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export function createAppTheme(options?: AppThemeOptions): ThemeOptions {
  const {
    primaryColor = '#7367F0',
    skin = 'default',
    fontFamily = DEFAULT_FONT_FAMILY,
    borderRadius = 6,
    direction = 'ltr',
  } = options ?? {};

  return {
    direction,
    components: overrides(skin),
    colorSchemes: colorSchemes(skin, primaryColor),
    ...spacing,
    shape: {
      borderRadius,
      customBorderRadius: {
        xs: Math.max(2, borderRadius - 4),
        sm: Math.max(4, borderRadius - 2),
        md: borderRadius,
        lg: borderRadius + 2,
        xl: borderRadius + 4,
      },
    },
    shadows: shadows('system'),
    typography: typography(fontFamily),
    customShadows: customShadows('system'),
    mainColorChannels: {
      light: '47 43 61',
      dark: '225 222 245',
      lightShadow: '47 43 61',
      darkShadow: '19 17 32',
    },
  } as ThemeOptions;
}
