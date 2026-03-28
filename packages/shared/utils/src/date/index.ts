/**
 * Date Utilities
 *
 * Comprehensive date handling utilities based on date-fns
 */

// Constants and configuration
export {
  DATE_FORMATS,
  LOCALES,
  DEFAULT_LOCALE,
  getLocale,
  TIMEZONES,
  DEFAULT_TIMEZONE,
} from './constants';
export type { DateFormatKey, LocaleKey, TimezoneKey } from './constants';

// Core utilities
export {
  toDate,
  isValidDate,
  parseDate,
  parseISODate,
  createDate,
  today,
  now,
  year,
  month,
  dayOfMonth,
  dayOfWeek,
  hours,
  minutes,
  seconds,
  milliseconds,
  weekOfYear,
  quarter,
  getDaysInMonth,
  getDaysInYearFn,
  getWeeksInMonthFn,
  getAge,
} from './utils';
export type { DateInput } from './utils';

// Formatting
export {
  format,
  formatRelative,
  formatDistanceBetween,
  formatFromNow,
  formatDurationString,
  formatIntervalDuration,
  formatRange,
} from './format';

// Manipulation
export {
  // Add operations
  addDays,
  addWeeks,
  addMonths,
  addYears,
  addHours,
  addMinutes,
  addSeconds,
  addDuration,
  // Subtract operations
  subDays,
  subWeeks,
  subMonths,
  subYears,
  subHours,
  subMinutes,
  subSeconds,
  subDuration,
  // Set operations
  withYear,
  withMonth,
  withDate,
  withHours,
  withMinutes,
  withSeconds,
  withMilliseconds,
  withValues,
} from './manipulation';

// Comparison
export {
  // Basic comparisons
  isBefore,
  isAfter,
  isEqual,
  isSameDay,
  isSameMonth,
  isSameYear,
  isSameWeek,
  isSameHour,
  isSameMinute,
  // Relative date checks
  isToday,
  isYesterday,
  isTomorrow,
  isPast,
  isFuture,
  // Day of week checks
  isWeekend,
  isWeekday,
  isMonday,
  isTuesday,
  isWednesday,
  isThursday,
  isFriday,
  isSaturday,
  isSunday,
  // Month boundary checks
  isFirstDayOfMonth,
  isLastDayOfMonth,
  // Sorting and extremes
  compareAscending,
  compareDescending,
  minDate,
  maxDate,
  // Difference calculations
  diffInDays,
  diffInWeeks,
  diffInMonths,
  diffInYears,
  diffInHours,
  diffInMinutes,
  diffInSeconds,
  diffInMilliseconds,
} from './comparison';

// Boundaries
export {
  startOf,
  endOf,
  startOfDayFn,
  endOfDayFn,
  startOfWeek,
  endOfWeek,
  startOfMonthFn,
  endOfMonthFn,
  startOfYearFn,
  endOfYearFn,
  // Re-exports from date-fns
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
} from './boundaries';

// Ranges
export {
  getDaysBetween,
  getWeeksBetween,
  getMonthsBetween,
  getYearsBetween,
  getHoursBetween,
  isInRange,
  doRangesOverlap,
  doRangesOverlapInclusive,
  clampDate,
  createRange,
  getDaysInRange,
  mergeRanges,
  getIntersection,
} from './ranges';
export type { DateRange } from './ranges';

// Timezone
export {
  toTimezone,
  fromTimezone,
  nowInTimezone,
  formatInTz,
  formatZonedDate,
  getTimezoneOffset,
  formatTimezoneOffset,
  getTimezoneAbbreviation,
  isSameDayInTz,
} from './timezone';
