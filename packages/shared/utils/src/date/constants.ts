/**
 * Date Format Constants
 *
 * Predefined date format patterns for consistent formatting across the application
 */

import { tr, enUS, Locale } from 'date-fns/locale';

/**
 * Common date format patterns
 */
export const DATE_FORMATS = {
  // Date only formats
  short: 'dd/MM/yyyy',
  medium: 'dd MMM yyyy',
  long: 'dd MMMM yyyy',
  full: 'EEEE, dd MMMM yyyy',

  // Time only formats
  time: 'HH:mm',
  timeWithSeconds: 'HH:mm:ss',
  time12h: 'hh:mm a',

  // Date and time formats
  dateTime: 'dd/MM/yyyy HH:mm',
  dateTimeWithSeconds: 'dd/MM/yyyy HH:mm:ss',
  dateTimeLong: 'dd MMMM yyyy HH:mm',
  dateTimeFull: 'EEEE, dd MMMM yyyy HH:mm',

  // ISO formats
  iso: 'yyyy-MM-dd',
  isoDateTime: "yyyy-MM-dd'T'HH:mm:ss",
  isoDateTimeTz: "yyyy-MM-dd'T'HH:mm:ssxxx",

  // Relative/Display formats
  monthYear: 'MMMM yyyy',
  monthDay: 'dd MMMM',
  weekday: 'EEEE',
  weekdayShort: 'EEE',

  // API formats
  apiDate: 'yyyy-MM-dd',
  apiDateTime: 'yyyy-MM-dd HH:mm:ss',
} as const;

/**
 * Type for DATE_FORMATS keys
 */
export type DateFormatKey = keyof typeof DATE_FORMATS;

/**
 * Supported locales
 */
export const LOCALES = {
  tr,
  en: enUS,
} as const;

/**
 * Type for locale keys
 */
export type LocaleKey = keyof typeof LOCALES;

/**
 * Default locale (Turkish)
 */
export const DEFAULT_LOCALE: LocaleKey = 'tr';

/**
 * Get locale object from key
 */
export function getLocale(localeKey: LocaleKey = DEFAULT_LOCALE): Locale {
  return LOCALES[localeKey];
}

/**
 * Common timezone identifiers
 */
export const TIMEZONES = {
  istanbul: 'Europe/Istanbul',
  utc: 'UTC',
  london: 'Europe/London',
  newYork: 'America/New_York',
  losAngeles: 'America/Los_Angeles',
  tokyo: 'Asia/Tokyo',
  berlin: 'Europe/Berlin',
} as const;

/**
 * Type for timezone keys
 */
export type TimezoneKey = keyof typeof TIMEZONES;

/**
 * Default timezone (Istanbul)
 */
export const DEFAULT_TIMEZONE = TIMEZONES.istanbul;
