/**
 * Date Utility Functions
 *
 * Core utility functions for date handling
 */

import {
  isValid,
  parseISO,
  parse as fnsParse,
  getYear,
  getMonth,
  getDate,
  getDay,
  getHours,
  getMinutes,
  getSeconds,
  getMilliseconds,
  getWeek,
  getQuarter,
  getDaysInMonth as fnGetDaysInMonth,
  getDaysInYear,
  getWeeksInMonth,
  differenceInYears,
} from 'date-fns';
import { DEFAULT_LOCALE, getLocale, LocaleKey } from './constants';

/**
 * Input type that can be converted to a Date
 */
export type DateInput = Date | string | number;

/**
 * Convert various input types to a Date object
 *
 * @param date - Date input (Date, ISO string, or timestamp)
 * @returns Date object
 *
 * @example
 * toDate(new Date()) // Date
 * toDate('2026-01-18') // Date
 * toDate(1737216000000) // Date
 */
export function toDate(date: DateInput): Date {
  if (date instanceof Date) {
    return date;
  }

  if (typeof date === 'string') {
    // Try ISO parse first
    const parsed = parseISO(date);
    if (isValid(parsed)) {
      return parsed;
    }
    // Fallback to Date constructor
    return new Date(date);
  }

  // number (timestamp)
  return new Date(date);
}

/**
 * Check if a value is a valid date
 *
 * @param date - Value to check
 * @returns True if valid date
 *
 * @example
 * isValidDate(new Date()) // true
 * isValidDate('invalid') // false
 */
export function isValidDate(date: unknown): date is Date {
  if (date instanceof Date) {
    return isValid(date);
  }

  if (typeof date === 'string' || typeof date === 'number') {
    return isValid(toDate(date));
  }

  return false;
}

/**
 * Parse a date string with a specific format
 *
 * @param dateString - Date string to parse
 * @param formatString - Format pattern
 * @param referenceDate - Reference date for parsing (default: now)
 * @param locale - Locale for parsing
 * @returns Parsed Date
 *
 * @example
 * parseDate('18/01/2026', 'dd/MM/yyyy')
 */
export function parseDate(
  dateString: string,
  formatString: string,
  referenceDate: Date = new Date(),
  locale: LocaleKey = DEFAULT_LOCALE,
): Date {
  return fnsParse(dateString, formatString, referenceDate, {
    locale: getLocale(locale),
  });
}

/**
 * Parse an ISO date string
 *
 * @param isoString - ISO 8601 date string
 * @returns Parsed Date
 */
export function parseISODate(isoString: string): Date {
  return parseISO(isoString);
}

/**
 * Create a new Date with specific values
 *
 * @example
 * createDate(2026, 0, 18) // January 18, 2026
 * createDate(2026, 0, 18, 14, 30) // January 18, 2026 14:30
 */
export function createDate(
  year: number,
  month: number,
  day: number,
  hours = 0,
  minutes = 0,
  seconds = 0,
  milliseconds = 0,
): Date {
  return new Date(year, month, day, hours, minutes, seconds, milliseconds);
}

/**
 * Get today's date at midnight
 */
export function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Get the current date and time
 */
export function now(): Date {
  return new Date();
}

// ============================================
// Getters
// ============================================

/**
 * Get year from date
 */
export function year(date: DateInput): number {
  return getYear(toDate(date));
}

/**
 * Get month from date (0-11)
 */
export function month(date: DateInput): number {
  return getMonth(toDate(date));
}

/**
 * Get day of month from date (1-31)
 */
export function dayOfMonth(date: DateInput): number {
  return getDate(toDate(date));
}

/**
 * Get day of week from date (0 = Sunday, 6 = Saturday)
 */
export function dayOfWeek(date: DateInput): number {
  return getDay(toDate(date));
}

/**
 * Get hours from date
 */
export function hours(date: DateInput): number {
  return getHours(toDate(date));
}

/**
 * Get minutes from date
 */
export function minutes(date: DateInput): number {
  return getMinutes(toDate(date));
}

/**
 * Get seconds from date
 */
export function seconds(date: DateInput): number {
  return getSeconds(toDate(date));
}

/**
 * Get milliseconds from date
 */
export function milliseconds(date: DateInput): number {
  return getMilliseconds(toDate(date));
}

/**
 * Get week number of the year
 */
export function weekOfYear(date: DateInput, locale: LocaleKey = DEFAULT_LOCALE): number {
  return getWeek(toDate(date), { locale: getLocale(locale) });
}

/**
 * Get quarter (1-4)
 */
export function quarter(date: DateInput): number {
  return getQuarter(toDate(date));
}

/**
 * Get the number of days in the month
 */
export function getDaysInMonth(date: DateInput): number {
  return fnGetDaysInMonth(toDate(date));
}

/**
 * Get the number of days in the year
 */
export function getDaysInYearFn(date: DateInput): number {
  return getDaysInYear(toDate(date));
}

/**
 * Get the number of weeks in a month
 */
export function getWeeksInMonthFn(date: DateInput, locale: LocaleKey = DEFAULT_LOCALE): number {
  return getWeeksInMonth(toDate(date), { locale: getLocale(locale) });
}

// ============================================
// Age & Duration
// ============================================

/**
 * Calculate age in years from a birth date
 *
 * @param birthDate - Birth date
 * @returns Age in years
 *
 * @example
 * getAge('1990-01-15') // 36 (in 2026)
 */
export function getAge(birthDate: DateInput): number {
  return differenceInYears(new Date(), toDate(birthDate));
}
