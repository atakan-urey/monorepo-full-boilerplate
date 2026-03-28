import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ============================================
// Tailwind CSS Utilities (Frontend-specific)
// ============================================

/**
 * Merge Tailwind CSS classes with clsx
 * @example
 * cn('px-4 py-2', isActive && 'bg-blue-500', className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ============================================
// Re-export common utilities from shared-utils
// ============================================

// Object utilities
export {
  pick,
  omit,
  removeUndefined,
  isEmpty,
  groupBy,
  uniqueBy,
  chunk,
  deepClone,
} from '@boilerplate/shared-utils/object';

// String utilities
export { truncate, capitalize, titleCase, slugify } from '@boilerplate/shared-utils/string';

// Function utilities
export { debounce, throttle, sleep, retry } from '@boilerplate/shared-utils/function';

// Format utilities
export {
  formatCurrency,
  formatNumber,
  formatBytes,
  formatPercent,
} from '@boilerplate/shared-utils/format';

// Parse utilities
export { safeJsonParse, parseNumber, parseBoolean } from '@boilerplate/shared-utils/parse';

// Validation utilities
export {
  isValidEmail,
  isValidObjectId,
  isValidUUID,
  isValidTurkishPhone,
  isValidUrl,
  isValidTCKN,
} from '@boilerplate/shared-utils/validation';

// ID utilities
export {
  generateId,
  randomString,
  generateShortId,
  generateUUID,
  generatePrefixedId,
} from '@boilerplate/shared-utils/id';

// ============================================
// Date utilities (using Intl API)
// For more complex date operations, use @boilerplate/shared-utils/date
// ============================================

/**
 * Format a date using Intl.DateTimeFormat
 * For date-fns based formatting, use @boilerplate/shared-utils/date
 */
export function formatDate(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
  locale = 'tr-TR',
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options,
  }).format(d);
}

/**
 * Format relative time (e.g., "2 hours ago") using Intl.RelativeTimeFormat
 * For date-fns based formatting, use formatFromNow from @boilerplate/shared-utils/date
 */
export function formatRelativeTime(date: Date | string | number, locale = 'tr-TR'): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (diffInSeconds < 60) {
    return rtf.format(-diffInSeconds, 'second');
  }
  if (diffInSeconds < 3600) {
    return rtf.format(-Math.floor(diffInSeconds / 60), 'minute');
  }
  if (diffInSeconds < 86400) {
    return rtf.format(-Math.floor(diffInSeconds / 3600), 'hour');
  }
  if (diffInSeconds < 2592000) {
    return rtf.format(-Math.floor(diffInSeconds / 86400), 'day');
  }
  if (diffInSeconds < 31536000) {
    return rtf.format(-Math.floor(diffInSeconds / 2592000), 'month');
  }
  return rtf.format(-Math.floor(diffInSeconds / 31536000), 'year');
}
