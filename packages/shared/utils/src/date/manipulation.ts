/**
 * Date Manipulation Functions
 *
 * Functions for adding, subtracting, and modifying dates
 */

import {
  addDays as fnsAddDays,
  addWeeks as fnsAddWeeks,
  addMonths as fnsAddMonths,
  addYears as fnsAddYears,
  addHours as fnsAddHours,
  addMinutes as fnsAddMinutes,
  addSeconds as fnsAddSeconds,
  subDays as fnsSubDays,
  subWeeks as fnsSubWeeks,
  subMonths as fnsSubMonths,
  subYears as fnsSubYears,
  subHours as fnsSubHours,
  subMinutes as fnsSubMinutes,
  subSeconds as fnsSubSeconds,
  add,
  sub,
  setYear,
  setMonth,
  setDate,
  setHours,
  setMinutes,
  setSeconds,
  setMilliseconds,
  set,
} from 'date-fns';
import type { Duration } from 'date-fns';
import { toDate, DateInput } from './utils';

// ============================================
// Add Operations
// ============================================

/**
 * Add days to a date
 */
export function addDays(date: DateInput, amount: number): Date {
  return fnsAddDays(toDate(date), amount);
}

/**
 * Add weeks to a date
 */
export function addWeeks(date: DateInput, amount: number): Date {
  return fnsAddWeeks(toDate(date), amount);
}

/**
 * Add months to a date
 */
export function addMonths(date: DateInput, amount: number): Date {
  return fnsAddMonths(toDate(date), amount);
}

/**
 * Add years to a date
 */
export function addYears(date: DateInput, amount: number): Date {
  return fnsAddYears(toDate(date), amount);
}

/**
 * Add hours to a date
 */
export function addHours(date: DateInput, amount: number): Date {
  return fnsAddHours(toDate(date), amount);
}

/**
 * Add minutes to a date
 */
export function addMinutes(date: DateInput, amount: number): Date {
  return fnsAddMinutes(toDate(date), amount);
}

/**
 * Add seconds to a date
 */
export function addSeconds(date: DateInput, amount: number): Date {
  return fnsAddSeconds(toDate(date), amount);
}

/**
 * Add a duration to a date
 *
 * @example
 * addDuration(date, { days: 1, hours: 2 })
 */
export function addDuration(date: DateInput, duration: Duration): Date {
  return add(toDate(date), duration);
}

// ============================================
// Subtract Operations
// ============================================

/**
 * Subtract days from a date
 */
export function subDays(date: DateInput, amount: number): Date {
  return fnsSubDays(toDate(date), amount);
}

/**
 * Subtract weeks from a date
 */
export function subWeeks(date: DateInput, amount: number): Date {
  return fnsSubWeeks(toDate(date), amount);
}

/**
 * Subtract months from a date
 */
export function subMonths(date: DateInput, amount: number): Date {
  return fnsSubMonths(toDate(date), amount);
}

/**
 * Subtract years from a date
 */
export function subYears(date: DateInput, amount: number): Date {
  return fnsSubYears(toDate(date), amount);
}

/**
 * Subtract hours from a date
 */
export function subHours(date: DateInput, amount: number): Date {
  return fnsSubHours(toDate(date), amount);
}

/**
 * Subtract minutes from a date
 */
export function subMinutes(date: DateInput, amount: number): Date {
  return fnsSubMinutes(toDate(date), amount);
}

/**
 * Subtract seconds from a date
 */
export function subSeconds(date: DateInput, amount: number): Date {
  return fnsSubSeconds(toDate(date), amount);
}

/**
 * Subtract a duration from a date
 *
 * @example
 * subDuration(date, { days: 1, hours: 2 })
 */
export function subDuration(date: DateInput, duration: Duration): Date {
  return sub(toDate(date), duration);
}

// ============================================
// Set Operations
// ============================================

/**
 * Set the year of a date
 */
export function withYear(date: DateInput, year: number): Date {
  return setYear(toDate(date), year);
}

/**
 * Set the month of a date (0-11)
 */
export function withMonth(date: DateInput, month: number): Date {
  return setMonth(toDate(date), month);
}

/**
 * Set the day of month of a date (1-31)
 */
export function withDate(date: DateInput, day: number): Date {
  return setDate(toDate(date), day);
}

/**
 * Set the hours of a date
 */
export function withHours(date: DateInput, hours: number): Date {
  return setHours(toDate(date), hours);
}

/**
 * Set the minutes of a date
 */
export function withMinutes(date: DateInput, minutes: number): Date {
  return setMinutes(toDate(date), minutes);
}

/**
 * Set the seconds of a date
 */
export function withSeconds(date: DateInput, seconds: number): Date {
  return setSeconds(toDate(date), seconds);
}

/**
 * Set the milliseconds of a date
 */
export function withMilliseconds(date: DateInput, milliseconds: number): Date {
  return setMilliseconds(toDate(date), milliseconds);
}

/**
 * Set multiple date values at once
 *
 * @example
 * withValues(date, { year: 2026, month: 0, date: 1, hours: 0, minutes: 0 })
 */
export function withValues(
  date: DateInput,
  values: {
    year?: number;
    month?: number;
    date?: number;
    hours?: number;
    minutes?: number;
    seconds?: number;
    milliseconds?: number;
  },
): Date {
  return set(toDate(date), values);
}
