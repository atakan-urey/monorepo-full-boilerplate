/**
 * Date Range Functions
 *
 * Functions for working with date ranges and intervals
 */

import {
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  eachYearOfInterval,
  eachHourOfInterval,
  isWithinInterval,
  areIntervalsOverlapping,
  clamp,
  Interval,
} from 'date-fns';
import { toDate, DateInput } from './utils';
import { DEFAULT_LOCALE, getLocale, LocaleKey } from './constants';

/**
 * Date range interface
 */
export interface DateRange {
  start: DateInput;
  end: DateInput;
}

/**
 * Convert DateRange to date-fns Interval
 */
function toInterval(range: DateRange): Interval {
  return {
    start: toDate(range.start),
    end: toDate(range.end),
  };
}

// ============================================
// Generate Date Arrays
// ============================================

/**
 * Get all days between two dates
 *
 * @example
 * getDaysBetween({ start: jan1, end: jan5 }) // [jan1, jan2, jan3, jan4, jan5]
 */
export function getDaysBetween(range: DateRange): Date[] {
  return eachDayOfInterval(toInterval(range));
}

/**
 * Get all weeks between two dates
 */
export function getWeeksBetween(
  range: DateRange,
  options?: { weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6; locale?: LocaleKey },
): Date[] {
  const fnsOptions: {
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    locale?: ReturnType<typeof getLocale>;
  } = {
    locale: options?.locale ? getLocale(options.locale) : getLocale(DEFAULT_LOCALE),
  };

  if (options?.weekStartsOn !== undefined) {
    fnsOptions.weekStartsOn = options.weekStartsOn;
  }

  return eachWeekOfInterval(toInterval(range), fnsOptions);
}

/**
 * Get all months between two dates
 */
export function getMonthsBetween(range: DateRange): Date[] {
  return eachMonthOfInterval(toInterval(range));
}

/**
 * Get all years between two dates
 */
export function getYearsBetween(range: DateRange): Date[] {
  return eachYearOfInterval(toInterval(range));
}

/**
 * Get all hours between two dates
 */
export function getHoursBetween(range: DateRange, step = 1): Date[] {
  return eachHourOfInterval(toInterval(range), { step });
}

// ============================================
// Range Checks
// ============================================

/**
 * Check if a date is within a range (inclusive)
 *
 * @example
 * isInRange(jan15, { start: jan1, end: jan31 }) // true
 */
export function isInRange(date: DateInput, range: DateRange): boolean {
  return isWithinInterval(toDate(date), toInterval(range));
}

/**
 * Check if two ranges overlap
 *
 * @example
 * doRangesOverlap(
 *   { start: jan1, end: jan15 },
 *   { start: jan10, end: jan20 }
 * ) // true
 */
export function doRangesOverlap(rangeLeft: DateRange, rangeRight: DateRange): boolean {
  return areIntervalsOverlapping(toInterval(rangeLeft), toInterval(rangeRight));
}

/**
 * Check if two ranges overlap (inclusive of edges)
 */
export function doRangesOverlapInclusive(rangeLeft: DateRange, rangeRight: DateRange): boolean {
  return areIntervalsOverlapping(toInterval(rangeLeft), toInterval(rangeRight), {
    inclusive: true,
  });
}

// ============================================
// Range Utilities
// ============================================

/**
 * Clamp a date to be within a range
 *
 * @example
 * clampDate(jan31, { start: jan1, end: jan15 }) // jan15
 * clampDate(jan10, { start: jan1, end: jan15 }) // jan10
 */
export function clampDate(date: DateInput, range: DateRange): Date {
  return clamp(toDate(date), toInterval(range));
}

/**
 * Create a date range
 */
export function createRange(start: DateInput, end: DateInput): DateRange {
  return { start, end };
}

/**
 * Get the number of days in a range (inclusive)
 */
export function getDaysInRange(range: DateRange): number {
  return getDaysBetween(range).length;
}

/**
 * Merge overlapping ranges into a single range
 */
export function mergeRanges(ranges: DateRange[]): DateRange[] {
  if (ranges.length === 0) return [];

  // Sort by start date
  const sorted = [...ranges].sort((a, b) => toDate(a.start).getTime() - toDate(b.start).getTime());

  const merged: DateRange[] = [sorted[0] as DateRange];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i] as DateRange;
    const lastMerged = merged[merged.length - 1] as DateRange;

    if (doRangesOverlapInclusive(lastMerged, current)) {
      // Merge ranges
      merged[merged.length - 1] = {
        start: lastMerged.start,
        end:
          toDate(lastMerged.end).getTime() > toDate(current.end).getTime()
            ? lastMerged.end
            : current.end,
      };
    } else {
      merged.push(current);
    }
  }

  return merged;
}

/**
 * Get the intersection of two ranges
 * Returns null if ranges don't overlap
 */
export function getIntersection(rangeLeft: DateRange, rangeRight: DateRange): DateRange | null {
  if (!doRangesOverlap(rangeLeft, rangeRight)) {
    return null;
  }

  const leftStart = toDate(rangeLeft.start);
  const leftEnd = toDate(rangeLeft.end);
  const rightStart = toDate(rangeRight.start);
  const rightEnd = toDate(rangeRight.end);

  return {
    start: leftStart > rightStart ? leftStart : rightStart,
    end: leftEnd < rightEnd ? leftEnd : rightEnd,
  };
}
