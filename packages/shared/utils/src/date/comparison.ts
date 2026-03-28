/**
 * Date Comparison Functions
 *
 * Functions for comparing dates and checking date conditions
 */

import {
  isBefore as fnsIsBefore,
  isAfter as fnsIsAfter,
  isEqual as fnsIsEqual,
  isSameDay as fnsIsSameDay,
  isSameMonth as fnsIsSameMonth,
  isSameYear as fnsIsSameYear,
  isSameWeek as fnsIsSameWeek,
  isSameHour as fnsIsSameHour,
  isSameMinute as fnsIsSameMinute,
  isToday as fnsIsToday,
  isYesterday as fnsIsYesterday,
  isTomorrow as fnsIsTomorrow,
  isPast as fnsIsPast,
  isFuture as fnsIsFuture,
  isWeekend as fnsIsWeekend,
  isMonday,
  isTuesday,
  isWednesday,
  isThursday,
  isFriday,
  isSaturday,
  isSunday,
  isFirstDayOfMonth,
  isLastDayOfMonth,
  compareAsc,
  compareDesc,
  min,
  max,
  differenceInDays,
  differenceInWeeks,
  differenceInMonths,
  differenceInYears,
  differenceInHours,
  differenceInMinutes,
  differenceInSeconds,
  differenceInMilliseconds,
} from 'date-fns';
import { toDate, DateInput } from './utils';
import { DEFAULT_LOCALE, getLocale, LocaleKey } from './constants';

// ============================================
// Basic Comparisons
// ============================================

/**
 * Check if first date is before second date
 */
export function isBefore(date: DateInput, dateToCompare: DateInput): boolean {
  return fnsIsBefore(toDate(date), toDate(dateToCompare));
}

/**
 * Check if first date is after second date
 */
export function isAfter(date: DateInput, dateToCompare: DateInput): boolean {
  return fnsIsAfter(toDate(date), toDate(dateToCompare));
}

/**
 * Check if two dates are equal
 */
export function isEqual(dateLeft: DateInput, dateRight: DateInput): boolean {
  return fnsIsEqual(toDate(dateLeft), toDate(dateRight));
}

/**
 * Check if two dates are on the same day
 */
export function isSameDay(dateLeft: DateInput, dateRight: DateInput): boolean {
  return fnsIsSameDay(toDate(dateLeft), toDate(dateRight));
}

/**
 * Check if two dates are in the same month
 */
export function isSameMonth(dateLeft: DateInput, dateRight: DateInput): boolean {
  return fnsIsSameMonth(toDate(dateLeft), toDate(dateRight));
}

/**
 * Check if two dates are in the same year
 */
export function isSameYear(dateLeft: DateInput, dateRight: DateInput): boolean {
  return fnsIsSameYear(toDate(dateLeft), toDate(dateRight));
}

/**
 * Check if two dates are in the same week
 */
export function isSameWeek(
  dateLeft: DateInput,
  dateRight: DateInput,
  options?: { weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6; locale?: LocaleKey },
): boolean {
  const fnsOptions: {
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    locale?: ReturnType<typeof getLocale>;
  } = {
    locale: options?.locale ? getLocale(options.locale) : getLocale(DEFAULT_LOCALE),
  };

  if (options?.weekStartsOn !== undefined) {
    fnsOptions.weekStartsOn = options.weekStartsOn;
  }

  return fnsIsSameWeek(toDate(dateLeft), toDate(dateRight), fnsOptions);
}

/**
 * Check if two dates are in the same hour
 */
export function isSameHour(dateLeft: DateInput, dateRight: DateInput): boolean {
  return fnsIsSameHour(toDate(dateLeft), toDate(dateRight));
}

/**
 * Check if two dates are in the same minute
 */
export function isSameMinute(dateLeft: DateInput, dateRight: DateInput): boolean {
  return fnsIsSameMinute(toDate(dateLeft), toDate(dateRight));
}

// ============================================
// Relative Date Checks
// ============================================

/**
 * Check if a date is today
 */
export function isToday(date: DateInput): boolean {
  return fnsIsToday(toDate(date));
}

/**
 * Check if a date is yesterday
 */
export function isYesterday(date: DateInput): boolean {
  return fnsIsYesterday(toDate(date));
}

/**
 * Check if a date is tomorrow
 */
export function isTomorrow(date: DateInput): boolean {
  return fnsIsTomorrow(toDate(date));
}

/**
 * Check if a date is in the past
 */
export function isPast(date: DateInput): boolean {
  return fnsIsPast(toDate(date));
}

/**
 * Check if a date is in the future
 */
export function isFuture(date: DateInput): boolean {
  return fnsIsFuture(toDate(date));
}

// ============================================
// Day of Week Checks
// ============================================

/**
 * Check if a date is a weekend (Saturday or Sunday)
 */
export function isWeekend(date: DateInput): boolean {
  return fnsIsWeekend(toDate(date));
}

/**
 * Check if a date is a weekday (Monday to Friday)
 */
export function isWeekday(date: DateInput): boolean {
  return !fnsIsWeekend(toDate(date));
}

/**
 * Check if date is Monday
 */
export { isMonday };

/**
 * Check if date is Tuesday
 */
export { isTuesday };

/**
 * Check if date is Wednesday
 */
export { isWednesday };

/**
 * Check if date is Thursday
 */
export { isThursday };

/**
 * Check if date is Friday
 */
export { isFriday };

/**
 * Check if date is Saturday
 */
export { isSaturday };

/**
 * Check if date is Sunday
 */
export { isSunday };

// ============================================
// Month Boundary Checks
// ============================================

/**
 * Check if date is the first day of month
 */
export { isFirstDayOfMonth };

/**
 * Check if date is the last day of month
 */
export { isLastDayOfMonth };

// ============================================
// Sorting and Extremes
// ============================================

/**
 * Compare two dates for sorting in ascending order
 */
export function compareAscending(dateLeft: DateInput, dateRight: DateInput): number {
  return compareAsc(toDate(dateLeft), toDate(dateRight));
}

/**
 * Compare two dates for sorting in descending order
 */
export function compareDescending(dateLeft: DateInput, dateRight: DateInput): number {
  return compareDesc(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the earliest date from an array
 */
export function minDate(...dates: DateInput[]): Date {
  return min(dates.map(toDate));
}

/**
 * Get the latest date from an array
 */
export function maxDate(...dates: DateInput[]): Date {
  return max(dates.map(toDate));
}

// ============================================
// Difference Calculations
// ============================================

/**
 * Get the number of full days between two dates
 */
export function diffInDays(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInDays(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of full weeks between two dates
 */
export function diffInWeeks(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInWeeks(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of full months between two dates
 */
export function diffInMonths(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInMonths(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of full years between two dates
 */
export function diffInYears(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInYears(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of full hours between two dates
 */
export function diffInHours(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInHours(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of full minutes between two dates
 */
export function diffInMinutes(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInMinutes(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of full seconds between two dates
 */
export function diffInSeconds(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInSeconds(toDate(dateLeft), toDate(dateRight));
}

/**
 * Get the number of milliseconds between two dates
 */
export function diffInMilliseconds(dateLeft: DateInput, dateRight: DateInput): number {
  return differenceInMilliseconds(toDate(dateLeft), toDate(dateRight));
}
