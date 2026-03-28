import { Dimensions, Platform, PixelRatio } from 'react-native';

// Re-export common utilities from shared-utils
export { debounce, throttle, sleep } from '@boilerplate/shared-utils/function';

export { truncate as truncateText, capitalize, slugify } from '@boilerplate/shared-utils/string';

export { formatCurrency, formatNumber, formatBytes } from '@boilerplate/shared-utils/format';

export {
  isValidEmail,
  isValidTurkishPhone,
  isValidUrl,
} from '@boilerplate/shared-utils/validation';

export { generateId, randomString, generateShortId } from '@boilerplate/shared-utils/id';

export { pick, omit, isEmpty, groupBy, chunk } from '@boilerplate/shared-utils/object';

// ============================================
// React Native Specific Utilities
// ============================================

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Base dimensions (design reference)
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

/**
 * Responsive width scaling
 */
export const wp = (widthPercent: number): number => {
  return PixelRatio.roundToNearestPixel((SCREEN_WIDTH * widthPercent) / 100);
};

/**
 * Responsive height scaling
 */
export const hp = (heightPercent: number): number => {
  return PixelRatio.roundToNearestPixel((SCREEN_HEIGHT * heightPercent) / 100);
};

/**
 * Scale based on design width
 */
export const scale = (size: number): number => {
  return (SCREEN_WIDTH / BASE_WIDTH) * size;
};

/**
 * Vertical scale based on design height
 */
export const verticalScale = (size: number): number => {
  return (SCREEN_HEIGHT / BASE_HEIGHT) * size;
};

/**
 * Moderate scale (less aggressive scaling)
 */
export const moderateScale = (size: number, factor = 0.5): number => {
  return size + (scale(size) - size) * factor;
};

/**
 * Check if device is iOS
 */
export const isIOS = Platform.OS === 'ios';

/**
 * Check if device is Android
 */
export const isAndroid = Platform.OS === 'android';

/**
 * Check if device is tablet
 */
export const isTablet = (): boolean => {
  const aspectRatio = SCREEN_HEIGHT / SCREEN_WIDTH;
  return aspectRatio < 1.6;
};

/**
 * Screen dimensions
 */
export const SCREEN_DIMENSIONS = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
};

/**
 * Format date using native Date API
 * For more complex date formatting, use @boilerplate/shared-utils/date
 */
export const formatDate = (
  date: Date | string,
  options?: Intl.DateTimeFormatOptions,
  locale = 'tr-TR',
): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(locale, options);
};

/**
 * Format relative time (e.g., "2 hours ago")
 * For more complex relative time formatting, use @boilerplate/shared-utils/date
 */
export const formatRelativeTime = (date: Date | string, locale = 'tr-TR'): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (diffDays > 0) return rtf.format(-diffDays, 'day');
  if (diffHours > 0) return rtf.format(-diffHours, 'hour');
  if (diffMins > 0) return rtf.format(-diffMins, 'minute');
  return rtf.format(-diffSecs, 'second');
};
