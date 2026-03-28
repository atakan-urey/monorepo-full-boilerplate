/**
 * Timezone Functions
 *
 * Functions for working with timezones using date-fns-tz
 */

import { toZonedTime, fromZonedTime, format as formatTz, formatInTimeZone } from 'date-fns-tz';
import { toDate, DateInput } from './utils';
import {
  DATE_FORMATS,
  DateFormatKey,
  DEFAULT_LOCALE,
  DEFAULT_TIMEZONE,
  getLocale,
  LocaleKey,
  TIMEZONES,
} from './constants';

// Re-export timezone constants
export { TIMEZONES, DEFAULT_TIMEZONE };

/**
 * Convert a date to a specific timezone
 *
 * @param date - Date to convert
 * @param timezone - Target timezone (e.g., 'Europe/Istanbul')
 * @returns Date in the target timezone
 *
 * @example
 * toTimezone(utcDate, 'Europe/Istanbul')
 */
export function toTimezone(date: DateInput, timezone: string = DEFAULT_TIMEZONE): Date {
  return toZonedTime(toDate(date), timezone);
}

/**
 * Convert a zoned date to UTC
 *
 * @param date - Zoned date
 * @param timezone - Source timezone
 * @returns UTC Date
 *
 * @example
 * fromTimezone(istanbulDate, 'Europe/Istanbul')
 */
export function fromTimezone(date: DateInput, timezone: string = DEFAULT_TIMEZONE): Date {
  return fromZonedTime(toDate(date), timezone);
}

/**
 * Get the current time in a specific timezone
 *
 * @param timezone - Target timezone
 * @returns Current date in the specified timezone
 *
 * @example
 * nowInTimezone('America/New_York')
 */
export function nowInTimezone(timezone: string = DEFAULT_TIMEZONE): Date {
  return toZonedTime(new Date(), timezone);
}

/**
 * Format a date in a specific timezone
 *
 * @param date - Date to format
 * @param formatKey - Format pattern or predefined key
 * @param timezone - Timezone to format in
 * @param locale - Locale for formatting
 * @returns Formatted date string
 *
 * @example
 * formatInTz(date, 'dateTime', 'America/New_York') // "18/01/2026 08:30"
 */
export function formatInTz(
  date: DateInput,
  formatKey: DateFormatKey | string = 'dateTime',
  timezone: string = DEFAULT_TIMEZONE,
  locale: LocaleKey = DEFAULT_LOCALE,
): string {
  const pattern = formatKey in DATE_FORMATS ? DATE_FORMATS[formatKey as DateFormatKey] : formatKey;

  return formatInTimeZone(toDate(date), timezone, pattern, {
    locale: getLocale(locale),
  });
}

/**
 * Format a zoned date (date already in a timezone)
 *
 * @param date - Zoned date
 * @param formatKey - Format pattern or predefined key
 * @param timezone - Timezone the date is in
 * @param locale - Locale for formatting
 * @returns Formatted date string
 */
export function formatZonedDate(
  date: DateInput,
  formatKey: DateFormatKey | string = 'dateTime',
  timezone: string = DEFAULT_TIMEZONE,
  locale: LocaleKey = DEFAULT_LOCALE,
): string {
  const pattern = formatKey in DATE_FORMATS ? DATE_FORMATS[formatKey as DateFormatKey] : formatKey;

  return formatTz(toDate(date), pattern, {
    timeZone: timezone,
    locale: getLocale(locale),
  });
}

/**
 * Get the timezone offset in hours for a date
 *
 * @param date - Date to check
 * @param timezone - Timezone to check
 * @returns Offset in hours (e.g., 3 for UTC+3)
 *
 * @example
 * getTimezoneOffset(new Date(), 'Europe/Istanbul') // 3
 */
export function getTimezoneOffset(
  date: DateInput = new Date(),
  timezone: string = DEFAULT_TIMEZONE,
): number {
  const dateObj = toDate(date);
  const zonedDate = toZonedTime(dateObj, timezone);

  // Calculate the offset in hours
  const utcTime = dateObj.getTime();
  const zonedTime = zonedDate.getTime();
  const offsetMs = zonedTime - utcTime;

  return offsetMs / (1000 * 60 * 60);
}

/**
 * Format timezone offset as string (e.g., "+03:00")
 *
 * @param date - Date to check
 * @param timezone - Timezone
 * @returns Formatted offset string
 */
export function formatTimezoneOffset(
  date: DateInput = new Date(),
  timezone: string = DEFAULT_TIMEZONE,
): string {
  return formatInTimeZone(toDate(date), timezone, 'xxx');
}

/**
 * Get timezone abbreviation
 *
 * @param date - Date to check
 * @param timezone - Timezone
 * @returns Timezone abbreviation (e.g., "TRT", "EST")
 */
export function getTimezoneAbbreviation(
  date: DateInput = new Date(),
  timezone: string = DEFAULT_TIMEZONE,
): string {
  return formatInTimeZone(toDate(date), timezone, 'zzz');
}

/**
 * Check if two dates are in the same day in a specific timezone
 *
 * @param dateLeft - First date
 * @param dateRight - Second date
 * @param timezone - Timezone to compare in
 * @returns True if same day in the timezone
 */
export function isSameDayInTz(
  dateLeft: DateInput,
  dateRight: DateInput,
  timezone: string = DEFAULT_TIMEZONE,
): boolean {
  const leftZoned = toZonedTime(toDate(dateLeft), timezone);
  const rightZoned = toZonedTime(toDate(dateRight), timezone);

  return (
    leftZoned.getFullYear() === rightZoned.getFullYear() &&
    leftZoned.getMonth() === rightZoned.getMonth() &&
    leftZoned.getDate() === rightZoned.getDate()
  );
}
