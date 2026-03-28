/**
 * Date Boundary Functions
 *
 * Functions for getting start/end of time periods
 */

import {
  startOfDay,
  endOfDay,
  startOfWeek as fnsStartOfWeek,
  endOfWeek as fnsEndOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  startOfYear,
  endOfYear,
  startOfHour,
  endOfHour,
  startOfMinute,
  endOfMinute,
  startOfSecond,
  endOfSecond,
} from 'date-fns';
import { toDate, DateInput } from './utils';
import { DEFAULT_LOCALE, getLocale, LocaleKey } from './constants';

// ============================================
// Day Boundaries
// ============================================

/**
 * Get the start of the day (00:00:00.000)
 */
export function startOf(date: DateInput, unit: 'day'): Date;
export function startOf(date: DateInput, unit: 'week', locale?: LocaleKey): Date;
export function startOf(date: DateInput, unit: 'month'): Date;
export function startOf(date: DateInput, unit: 'quarter'): Date;
export function startOf(date: DateInput, unit: 'year'): Date;
export function startOf(date: DateInput, unit: 'hour'): Date;
export function startOf(date: DateInput, unit: 'minute'): Date;
export function startOf(date: DateInput, unit: 'second'): Date;
export function startOf(
  date: DateInput,
  unit: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'hour' | 'minute' | 'second',
  locale?: LocaleKey,
): Date {
  const dateObj = toDate(date);

  switch (unit) {
    case 'day':
      return startOfDay(dateObj);
    case 'week':
      return fnsStartOfWeek(dateObj, { locale: getLocale(locale ?? DEFAULT_LOCALE) });
    case 'month':
      return startOfMonth(dateObj);
    case 'quarter':
      return startOfQuarter(dateObj);
    case 'year':
      return startOfYear(dateObj);
    case 'hour':
      return startOfHour(dateObj);
    case 'minute':
      return startOfMinute(dateObj);
    case 'second':
      return startOfSecond(dateObj);
  }
}

/**
 * Get the end of a time period
 */
export function endOf(date: DateInput, unit: 'day'): Date;
export function endOf(date: DateInput, unit: 'week', locale?: LocaleKey): Date;
export function endOf(date: DateInput, unit: 'month'): Date;
export function endOf(date: DateInput, unit: 'quarter'): Date;
export function endOf(date: DateInput, unit: 'year'): Date;
export function endOf(date: DateInput, unit: 'hour'): Date;
export function endOf(date: DateInput, unit: 'minute'): Date;
export function endOf(date: DateInput, unit: 'second'): Date;
export function endOf(
  date: DateInput,
  unit: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'hour' | 'minute' | 'second',
  locale?: LocaleKey,
): Date {
  const dateObj = toDate(date);

  switch (unit) {
    case 'day':
      return endOfDay(dateObj);
    case 'week':
      return fnsEndOfWeek(dateObj, { locale: getLocale(locale ?? DEFAULT_LOCALE) });
    case 'month':
      return endOfMonth(dateObj);
    case 'quarter':
      return endOfQuarter(dateObj);
    case 'year':
      return endOfYear(dateObj);
    case 'hour':
      return endOfHour(dateObj);
    case 'minute':
      return endOfMinute(dateObj);
    case 'second':
      return endOfSecond(dateObj);
  }
}

// ============================================
// Convenience Aliases
// ============================================

/**
 * Get start of day
 */
export function startOfDayFn(date: DateInput): Date {
  return startOfDay(toDate(date));
}

/**
 * Get end of day
 */
export function endOfDayFn(date: DateInput): Date {
  return endOfDay(toDate(date));
}

/**
 * Get start of week
 */
export function startOfWeek(date: DateInput, locale: LocaleKey = DEFAULT_LOCALE): Date {
  return fnsStartOfWeek(toDate(date), { locale: getLocale(locale) });
}

/**
 * Get end of week
 */
export function endOfWeek(date: DateInput, locale: LocaleKey = DEFAULT_LOCALE): Date {
  return fnsEndOfWeek(toDate(date), { locale: getLocale(locale) });
}

/**
 * Get start of month
 */
export function startOfMonthFn(date: DateInput): Date {
  return startOfMonth(toDate(date));
}

/**
 * Get end of month
 */
export function endOfMonthFn(date: DateInput): Date {
  return endOfMonth(toDate(date));
}

/**
 * Get start of year
 */
export function startOfYearFn(date: DateInput): Date {
  return startOfYear(toDate(date));
}

/**
 * Get end of year
 */
export function endOfYearFn(date: DateInput): Date {
  return endOfYear(toDate(date));
}

// Re-export originals for direct use
export {
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  startOfYear,
  endOfYear,
  startOfHour,
  endOfHour,
  startOfMinute,
  endOfMinute,
  startOfSecond,
  endOfSecond,
};
