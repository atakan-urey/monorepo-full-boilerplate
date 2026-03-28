/**
 * Date Formatting Functions
 *
 * Functions for formatting dates to strings using various patterns
 */

import {
  format as fnsFormat,
  formatRelative as fnsFormatRelative,
  formatDistance,
  formatDistanceToNow,
  formatDuration,
  intervalToDuration,
} from 'date-fns';
import type { Duration } from 'date-fns';
import { DATE_FORMATS, DateFormatKey, getLocale, LocaleKey, DEFAULT_LOCALE } from './constants';
import { toDate, DateInput } from './utils';

/**
 * Format a date using a predefined format or custom pattern
 *
 * @param date - Date to format
 * @param formatKey - Predefined format key or custom format string
 * @param locale - Locale for formatting (default: Turkish)
 * @returns Formatted date string
 *
 * @example
 * format(new Date(), 'long') // "18 Ocak 2026"
 * format(new Date(), 'short') // "18/01/2026"
 * format(new Date(), 'dd.MM.yyyy') // "18.01.2026"
 */
export function format(
  date: DateInput,
  formatKey: DateFormatKey | string = 'medium',
  locale: LocaleKey = DEFAULT_LOCALE,
): string {
  const dateObj = toDate(date);
  const pattern = formatKey in DATE_FORMATS ? DATE_FORMATS[formatKey as DateFormatKey] : formatKey;

  return fnsFormat(dateObj, pattern, { locale: getLocale(locale) });
}

/**
 * Format a date relative to the current date
 *
 * @param date - Date to format
 * @param baseDate - Base date for comparison (default: now)
 * @param locale - Locale for formatting
 * @returns Relative formatted string like "yesterday", "last Friday", etc.
 *
 * @example
 * formatRelative(yesterday) // "dün 14:30'da"
 * formatRelative(lastWeek) // "geçen Cuma 14:30'da"
 */
export function formatRelative(
  date: DateInput,
  baseDate: DateInput = new Date(),
  locale: LocaleKey = DEFAULT_LOCALE,
): string {
  return fnsFormatRelative(toDate(date), toDate(baseDate), {
    locale: getLocale(locale),
  });
}

/**
 * Format the distance between two dates in words
 *
 * @param date - Start date
 * @param baseDate - End date (default: now)
 * @param options - Formatting options
 * @returns Distance string like "about 2 hours"
 *
 * @example
 * formatDistanceBetween(pastDate, now) // "yaklaşık 2 saat"
 * formatDistanceBetween(pastDate, now, { addSuffix: true }) // "yaklaşık 2 saat önce"
 */
export function formatDistanceBetween(
  date: DateInput,
  baseDate: DateInput = new Date(),
  options: {
    addSuffix?: boolean;
    includeSeconds?: boolean;
    locale?: LocaleKey;
  } = {},
): string {
  const { addSuffix = false, includeSeconds = false, locale = DEFAULT_LOCALE } = options;

  return formatDistance(toDate(date), toDate(baseDate), {
    addSuffix,
    includeSeconds,
    locale: getLocale(locale),
  });
}

/**
 * Format distance from a date to now
 *
 * @param date - Date to compare with now
 * @param options - Formatting options
 * @returns Distance string from now
 *
 * @example
 * formatFromNow(pastDate) // "2 saat önce"
 * formatFromNow(futureDate) // "3 gün içinde"
 */
export function formatFromNow(
  date: DateInput,
  options: {
    addSuffix?: boolean;
    includeSeconds?: boolean;
    locale?: LocaleKey;
  } = {},
): string {
  const { addSuffix = true, includeSeconds = false, locale = DEFAULT_LOCALE } = options;

  return formatDistanceToNow(toDate(date), {
    addSuffix,
    includeSeconds,
    locale: getLocale(locale),
  });
}

/**
 * Format a duration object to a readable string
 *
 * @param duration - Duration object with years, months, days, hours, minutes, seconds
 * @param options - Formatting options
 * @returns Formatted duration string
 *
 * @example
 * formatDurationString({ hours: 2, minutes: 30 }) // "2 saat 30 dakika"
 */
export function formatDurationString(
  duration: Duration,
  options: {
    format?: Array<keyof Duration>;
    zero?: boolean;
    delimiter?: string;
    locale?: LocaleKey;
  } = {},
): string {
  const { locale = DEFAULT_LOCALE, ...rest } = options;

  return formatDuration(duration, {
    ...rest,
    locale: getLocale(locale),
  });
}

/**
 * Format the duration between two dates
 *
 * @param start - Start date
 * @param end - End date
 * @param options - Formatting options
 * @returns Formatted duration between dates
 *
 * @example
 * formatIntervalDuration(startDate, endDate) // "1 yıl 2 ay 3 gün"
 */
export function formatIntervalDuration(
  start: DateInput,
  end: DateInput,
  options: {
    format?: Array<keyof Duration>;
    zero?: boolean;
    delimiter?: string;
    locale?: LocaleKey;
  } = {},
): string {
  const duration = intervalToDuration({
    start: toDate(start),
    end: toDate(end),
  });

  return formatDurationString(duration, options);
}

/**
 * Format a date range as a string
 *
 * @param start - Start date
 * @param end - End date
 * @param formatKey - Format pattern or key
 * @param locale - Locale for formatting
 * @returns Formatted range string
 *
 * @example
 * formatRange(startDate, endDate, 'medium') // "18 Oca 2026 - 25 Oca 2026"
 */
export function formatRange(
  start: DateInput,
  end: DateInput,
  formatKey: DateFormatKey | string = 'medium',
  locale: LocaleKey = DEFAULT_LOCALE,
): string {
  const startStr = format(start, formatKey, locale);
  const endStr = format(end, formatKey, locale);

  return `${startStr} - ${endStr}`;
}
