/**
 * Date utility functions
 *
 * @deprecated Use @boilerplate/shared-utils instead for comprehensive date handling
 *
 * @example
 * ```typescript
 * // New way - recommended
 * import { format, addDays, isPast, isToday } from '@boilerplate/shared-utils';
 *
 * // Old way - deprecated
 * import { addDays, isPast } from '@boilerplate/shared-backend/utils';
 * ```
 *
 * Migration guide:
 * - now() -> Use new Date().toISOString() or format(new Date(), 'isoDateTime')
 * - unixTimestamp() -> Math.floor(Date.now() / 1000)
 * - addDays(date, n) -> addDays(date, n) from shared-utils
 * - addHours(date, n) -> addHours(date, n) from shared-utils
 * - addMinutes(date, n) -> addMinutes(date, n) from shared-utils
 * - isPast(date) -> isPast(date) from shared-utils
 * - isFuture(date) -> isFuture(date) from shared-utils
 * - diffInDays(d1, d2) -> diffInDays(d1, d2) from shared-utils
 * - diffInHours(d1, d2) -> diffInHours(d1, d2) from shared-utils
 * - diffInMinutes(d1, d2) -> diffInMinutes(d1, d2) from shared-utils
 * - formatDate(date) -> format(date, 'iso') from shared-utils
 * - formatTime(date) -> format(date, 'timeWithSeconds') from shared-utils
 * - startOfDay(date) -> startOfDay(date) from shared-utils
 * - endOfDay(date) -> endOfDay(date) from shared-utils
 * - isSameDay(d1, d2) -> isSameDay(d1, d2) from shared-utils
 */

/**
 * Get current timestamp in ISO format
 * @deprecated Use new Date().toISOString() or format(new Date(), 'isoDateTime') from @boilerplate/shared-utils
 */
export const now = (): string => {
  return new Date().toISOString();
};

/**
 * Get current Unix timestamp (seconds)
 * @deprecated Use Math.floor(Date.now() / 1000) directly
 */
export const unixTimestamp = (): number => {
  return Math.floor(Date.now() / 1000);
};

/**
 * Add days to a date
 * @deprecated Use addDays from @boilerplate/shared-utils
 */
export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

/**
 * Add hours to a date
 * @deprecated Use addHours from @boilerplate/shared-utils
 */
export const addHours = (date: Date, hours: number): Date => {
  const result = new Date(date);
  result.setHours(result.getHours() + hours);
  return result;
};

/**
 * Add minutes to a date
 * @deprecated Use addMinutes from @boilerplate/shared-utils
 */
export const addMinutes = (date: Date, minutes: number): Date => {
  const result = new Date(date);
  result.setMinutes(result.getMinutes() + minutes);
  return result;
};

/**
 * Check if a date is in the past
 * @deprecated Use isPast from @boilerplate/shared-utils
 */
export const isPast = (date: Date): boolean => {
  return date.getTime() < Date.now();
};

/**
 * Check if a date is in the future
 * @deprecated Use isFuture from @boilerplate/shared-utils
 */
export const isFuture = (date: Date): boolean => {
  return date.getTime() > Date.now();
};

/**
 * Get the difference between two dates in days
 * @deprecated Use diffInDays from @boilerplate/shared-utils
 */
export const diffInDays = (date1: Date, date2: Date): number => {
  const diff = Math.abs(date1.getTime() - date2.getTime());
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

/**
 * Get the difference between two dates in hours
 * @deprecated Use diffInHours from @boilerplate/shared-utils
 */
export const diffInHours = (date1: Date, date2: Date): number => {
  const diff = Math.abs(date1.getTime() - date2.getTime());
  return Math.floor(diff / (1000 * 60 * 60));
};

/**
 * Get the difference between two dates in minutes
 * @deprecated Use diffInMinutes from @boilerplate/shared-utils
 */
export const diffInMinutes = (date1: Date, date2: Date): number => {
  const diff = Math.abs(date1.getTime() - date2.getTime());
  return Math.floor(diff / (1000 * 60));
};

/**
 * Format date to YYYY-MM-DD
 * @deprecated Use format(date, 'iso') from @boilerplate/shared-utils
 */
export const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0] ?? '';
};

/**
 * Format date to HH:mm:ss
 * @deprecated Use format(date, 'timeWithSeconds') from @boilerplate/shared-utils
 */
export const formatTime = (date: Date): string => {
  return date.toISOString().split('T')[1]?.split('.')[0] ?? '';
};

/**
 * Get start of day
 * @deprecated Use startOfDay from @boilerplate/shared-utils
 */
export const startOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

/**
 * Get end of day
 * @deprecated Use endOfDay from @boilerplate/shared-utils
 */
export const endOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
};

/**
 * Check if two dates are the same day
 * @deprecated Use isSameDay from @boilerplate/shared-utils
 */
export const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};
