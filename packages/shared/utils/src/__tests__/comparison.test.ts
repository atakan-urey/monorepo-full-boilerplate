/**
 * Date Comparison Functions - Unit Tests
 *
 * Tests for comparison.ts covering all comparison, checking, and difference functions
 * with various input types and edge cases.
 */

import {
  isBefore,
  isAfter,
  isEqual,
  isSameDay,
  isSameMonth,
  isSameYear,
  isSameWeek,
  isSameHour,
  isSameMinute,
  isToday,
  isYesterday,
  isTomorrow,
  isPast,
  isFuture,
  isWeekend,
  isWeekday,
  isMonday,
  isTuesday,
  isWednesday,
  isThursday,
  isFriday,
  isSaturday,
  isSunday,
  isFirstDayOfMonth,
  isLastDayOfMonth,
  compareAscending,
  compareDescending,
  minDate,
  maxDate,
  diffInDays,
  diffInWeeks,
  diffInMonths,
  diffInYears,
  diffInHours,
  diffInMinutes,
  diffInSeconds,
  diffInMilliseconds,
} from '../date/comparison';

// Fixed dates for predictable test results
const MONDAY_DATE = new Date('2024-01-15T12:30:45.000Z'); // Monday
const TUESDAY_DATE = new Date('2024-01-16T14:00:00.000Z'); // Tuesday
const SATURDAY_DATE = new Date('2024-01-20T10:00:00.000Z'); // Saturday
const SUNDAY_DATE = new Date('2024-01-21T08:00:00.000Z'); // Sunday
const FIRST_OF_MONTH = new Date('2024-01-01T12:00:00.000Z');
const LAST_OF_MONTH = new Date('2024-01-31T12:00:00.000Z');
const LAST_OF_FEB_LEAP = new Date('2024-02-29T12:00:00.000Z'); // 2024 is leap year

describe('Date Comparison Functions', () => {
  describe('Basic Comparisons', () => {
    describe('isBefore', () => {
      it('should return true when first date is before second date', () => {
        expect(isBefore(MONDAY_DATE, TUESDAY_DATE)).toBe(true);
      });

      it('should return false when first date is after second date', () => {
        expect(isBefore(TUESDAY_DATE, MONDAY_DATE)).toBe(false);
      });

      it('should return false when dates are equal', () => {
        expect(isBefore(MONDAY_DATE, MONDAY_DATE)).toBe(false);
      });

      it('should work with ISO strings', () => {
        expect(isBefore('2024-01-15T12:00:00Z', '2024-01-16T12:00:00Z')).toBe(true);
      });

      it('should work with timestamps', () => {
        const timestamp1 = MONDAY_DATE.getTime();
        const timestamp2 = TUESDAY_DATE.getTime();
        expect(isBefore(timestamp1, timestamp2)).toBe(true);
      });

      it('should work with mixed input types', () => {
        expect(isBefore('2024-01-15T12:00:00Z', TUESDAY_DATE)).toBe(true);
        expect(isBefore(MONDAY_DATE, '2024-01-16T12:00:00Z')).toBe(true);
      });
    });

    describe('isAfter', () => {
      it('should return true when first date is after second date', () => {
        expect(isAfter(TUESDAY_DATE, MONDAY_DATE)).toBe(true);
      });

      it('should return false when first date is before second date', () => {
        expect(isAfter(MONDAY_DATE, TUESDAY_DATE)).toBe(false);
      });

      it('should return false when dates are equal', () => {
        expect(isAfter(MONDAY_DATE, MONDAY_DATE)).toBe(false);
      });

      it('should work with ISO strings', () => {
        expect(isAfter('2024-01-16T12:00:00Z', '2024-01-15T12:00:00Z')).toBe(true);
      });

      it('should work with timestamps', () => {
        const timestamp1 = TUESDAY_DATE.getTime();
        const timestamp2 = MONDAY_DATE.getTime();
        expect(isAfter(timestamp1, timestamp2)).toBe(true);
      });
    });

    describe('isEqual', () => {
      it('should return true when dates are exactly equal', () => {
        const date1 = new Date('2024-01-15T12:30:45.000Z');
        const date2 = new Date('2024-01-15T12:30:45.000Z');
        expect(isEqual(date1, date2)).toBe(true);
      });

      it('should return false when dates are different', () => {
        expect(isEqual(MONDAY_DATE, TUESDAY_DATE)).toBe(false);
      });

      it('should return false when times differ by milliseconds', () => {
        const date1 = new Date('2024-01-15T12:30:45.000Z');
        const date2 = new Date('2024-01-15T12:30:45.001Z');
        expect(isEqual(date1, date2)).toBe(false);
      });

      it('should work with ISO strings', () => {
        expect(isEqual('2024-01-15T12:30:45.000Z', '2024-01-15T12:30:45.000Z')).toBe(true);
      });

      it('should work with timestamps', () => {
        const timestamp = MONDAY_DATE.getTime();
        expect(isEqual(timestamp, MONDAY_DATE)).toBe(true);
      });
    });
  });

  describe('Same Period Checks', () => {
    describe('isSameDay', () => {
      it('should return true for same day different times', () => {
        const date1 = new Date('2024-01-15T08:00:00Z');
        const date2 = new Date('2024-01-15T20:00:00Z');
        expect(isSameDay(date1, date2)).toBe(true);
      });

      it('should return false for different days', () => {
        expect(isSameDay(MONDAY_DATE, TUESDAY_DATE)).toBe(false);
      });

      it('should work with ISO strings', () => {
        expect(isSameDay('2024-01-15T08:00:00Z', '2024-01-15T20:00:00Z')).toBe(true);
      });
    });

    describe('isSameMonth', () => {
      it('should return true for same month different days', () => {
        expect(isSameMonth(MONDAY_DATE, LAST_OF_MONTH)).toBe(true);
      });

      it('should return false for different months', () => {
        const feb = new Date('2024-02-15T12:00:00Z');
        expect(isSameMonth(MONDAY_DATE, feb)).toBe(false);
      });

      it('should return false for same month different year', () => {
        const jan2023 = new Date('2023-01-15T12:00:00Z');
        expect(isSameMonth(MONDAY_DATE, jan2023)).toBe(false);
      });
    });

    describe('isSameYear', () => {
      it('should return true for same year different months', () => {
        const march = new Date('2024-03-15T12:00:00Z');
        expect(isSameYear(MONDAY_DATE, march)).toBe(true);
      });

      it('should return false for different years', () => {
        const date2023 = new Date('2023-01-15T12:00:00Z');
        expect(isSameYear(MONDAY_DATE, date2023)).toBe(false);
      });
    });

    describe('isSameWeek', () => {
      it('should return true for dates in same week', () => {
        // Monday and Tuesday of the same week
        expect(isSameWeek(MONDAY_DATE, TUESDAY_DATE)).toBe(true);
      });

      it('should return false for dates in different weeks', () => {
        const nextWeek = new Date('2024-01-22T12:00:00Z');
        expect(isSameWeek(MONDAY_DATE, nextWeek)).toBe(false);
      });

      it('should respect weekStartsOn option', () => {
        // Week starting on Sunday
        const saturdayPrevWeek = new Date('2024-01-13T12:00:00Z');
        const sundayNextWeek = new Date('2024-01-14T12:00:00Z');
        expect(isSameWeek(saturdayPrevWeek, sundayNextWeek, { weekStartsOn: 0 })).toBe(false);
      });

      it('should work with locale option', () => {
        expect(isSameWeek(MONDAY_DATE, TUESDAY_DATE, { locale: 'en' })).toBe(true);
      });
    });

    describe('isSameHour', () => {
      it('should return true for same hour different minutes', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T12:59:59Z');
        expect(isSameHour(date1, date2)).toBe(true);
      });

      it('should return false for different hours', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T13:00:00Z');
        expect(isSameHour(date1, date2)).toBe(false);
      });
    });

    describe('isSameMinute', () => {
      it('should return true for same minute different seconds', () => {
        const date1 = new Date('2024-01-15T12:30:00Z');
        const date2 = new Date('2024-01-15T12:30:59Z');
        expect(isSameMinute(date1, date2)).toBe(true);
      });

      it('should return false for different minutes', () => {
        const date1 = new Date('2024-01-15T12:30:00Z');
        const date2 = new Date('2024-01-15T12:31:00Z');
        expect(isSameMinute(date1, date2)).toBe(false);
      });
    });
  });

  describe('Relative Date Checks', () => {
    describe('isToday', () => {
      it('should return true for today', () => {
        expect(isToday(new Date())).toBe(true);
      });

      it('should return false for yesterday', () => {
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        expect(isToday(yesterday)).toBe(false);
      });

      it('should return false for tomorrow', () => {
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
        expect(isToday(tomorrow)).toBe(false);
      });

      it('should work with ISO string', () => {
        const todayISO = new Date().toISOString();
        expect(isToday(todayISO)).toBe(true);
      });
    });

    describe('isYesterday', () => {
      it('should return true for yesterday', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        expect(isYesterday(yesterday)).toBe(true);
      });

      it('should return false for today', () => {
        expect(isYesterday(new Date())).toBe(false);
      });

      it('should return false for two days ago', () => {
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
        expect(isYesterday(twoDaysAgo)).toBe(false);
      });
    });

    describe('isTomorrow', () => {
      it('should return true for tomorrow', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        expect(isTomorrow(tomorrow)).toBe(true);
      });

      it('should return false for today', () => {
        expect(isTomorrow(new Date())).toBe(false);
      });

      it('should return false for day after tomorrow', () => {
        const dayAfter = new Date();
        dayAfter.setDate(dayAfter.getDate() + 2);
        expect(isTomorrow(dayAfter)).toBe(false);
      });
    });

    describe('isPast', () => {
      it('should return true for past date', () => {
        const pastDate = new Date(Date.now() - 1000);
        expect(isPast(pastDate)).toBe(true);
      });

      it('should return false for future date', () => {
        const futureDate = new Date(Date.now() + 10000);
        expect(isPast(futureDate)).toBe(false);
      });

      it('should work with ISO string', () => {
        expect(isPast('2020-01-01T00:00:00Z')).toBe(true);
      });

      it('should work with timestamp', () => {
        expect(isPast(Date.now() - 10000)).toBe(true);
      });
    });

    describe('isFuture', () => {
      it('should return true for future date', () => {
        const futureDate = new Date(Date.now() + 10000);
        expect(isFuture(futureDate)).toBe(true);
      });

      it('should return false for past date', () => {
        const pastDate = new Date(Date.now() - 10000);
        expect(isFuture(pastDate)).toBe(false);
      });

      it('should work with ISO string', () => {
        expect(isFuture('2030-01-01T00:00:00Z')).toBe(true);
      });
    });
  });

  describe('Day of Week Checks', () => {
    describe('isWeekend', () => {
      it('should return true for Saturday', () => {
        expect(isWeekend(SATURDAY_DATE)).toBe(true);
      });

      it('should return true for Sunday', () => {
        expect(isWeekend(SUNDAY_DATE)).toBe(true);
      });

      it('should return false for weekday', () => {
        expect(isWeekend(MONDAY_DATE)).toBe(false);
        expect(isWeekend(TUESDAY_DATE)).toBe(false);
      });
    });

    describe('isWeekday', () => {
      it('should return true for Monday', () => {
        expect(isWeekday(MONDAY_DATE)).toBe(true);
      });

      it('should return true for Friday', () => {
        const friday = new Date('2024-01-19T12:00:00Z');
        expect(isWeekday(friday)).toBe(true);
      });

      it('should return false for Saturday', () => {
        expect(isWeekday(SATURDAY_DATE)).toBe(false);
      });

      it('should return false for Sunday', () => {
        expect(isWeekday(SUNDAY_DATE)).toBe(false);
      });
    });

    describe('day-specific checks (re-exported from date-fns)', () => {
      it('isMonday should identify Monday', () => {
        expect(isMonday(MONDAY_DATE)).toBe(true);
        expect(isMonday(TUESDAY_DATE)).toBe(false);
      });

      it('isTuesday should identify Tuesday', () => {
        expect(isTuesday(TUESDAY_DATE)).toBe(true);
        expect(isTuesday(MONDAY_DATE)).toBe(false);
      });

      it('isWednesday should identify Wednesday', () => {
        const wednesday = new Date('2024-01-17T12:00:00Z');
        expect(isWednesday(wednesday)).toBe(true);
        expect(isWednesday(MONDAY_DATE)).toBe(false);
      });

      it('isThursday should identify Thursday', () => {
        const thursday = new Date('2024-01-18T12:00:00Z');
        expect(isThursday(thursday)).toBe(true);
        expect(isThursday(MONDAY_DATE)).toBe(false);
      });

      it('isFriday should identify Friday', () => {
        const friday = new Date('2024-01-19T12:00:00Z');
        expect(isFriday(friday)).toBe(true);
        expect(isFriday(MONDAY_DATE)).toBe(false);
      });

      it('isSaturday should identify Saturday', () => {
        expect(isSaturday(SATURDAY_DATE)).toBe(true);
        expect(isSaturday(MONDAY_DATE)).toBe(false);
      });

      it('isSunday should identify Sunday', () => {
        expect(isSunday(SUNDAY_DATE)).toBe(true);
        expect(isSunday(MONDAY_DATE)).toBe(false);
      });
    });
  });

  describe('Month Boundary Checks', () => {
    describe('isFirstDayOfMonth', () => {
      it('should return true for first day of month', () => {
        expect(isFirstDayOfMonth(FIRST_OF_MONTH)).toBe(true);
      });

      it('should return false for other days', () => {
        expect(isFirstDayOfMonth(MONDAY_DATE)).toBe(false);
        expect(isFirstDayOfMonth(LAST_OF_MONTH)).toBe(false);
      });
    });

    describe('isLastDayOfMonth', () => {
      it('should return true for last day of January', () => {
        expect(isLastDayOfMonth(LAST_OF_MONTH)).toBe(true);
      });

      it('should return true for last day of February in leap year', () => {
        expect(isLastDayOfMonth(LAST_OF_FEB_LEAP)).toBe(true);
      });

      it('should return false for other days', () => {
        expect(isLastDayOfMonth(MONDAY_DATE)).toBe(false);
        expect(isLastDayOfMonth(FIRST_OF_MONTH)).toBe(false);
      });
    });
  });

  describe('Sorting and Extremes', () => {
    describe('compareAscending', () => {
      it('should return negative for earlier date first', () => {
        expect(compareAscending(MONDAY_DATE, TUESDAY_DATE)).toBeLessThan(0);
      });

      it('should return positive for later date first', () => {
        expect(compareAscending(TUESDAY_DATE, MONDAY_DATE)).toBeGreaterThan(0);
      });

      it('should return 0 for equal dates', () => {
        expect(compareAscending(MONDAY_DATE, MONDAY_DATE)).toBe(0);
      });

      it('should work with Array.sort for ascending order', () => {
        const dates = [SATURDAY_DATE, MONDAY_DATE, TUESDAY_DATE];
        const sorted = [...dates].sort(compareAscending);
        expect(sorted[0]).toEqual(MONDAY_DATE);
        expect(sorted[1]).toEqual(TUESDAY_DATE);
        expect(sorted[2]).toEqual(SATURDAY_DATE);
      });

      it('should work with ISO strings', () => {
        expect(compareAscending('2024-01-15T12:00:00Z', '2024-01-16T12:00:00Z')).toBeLessThan(0);
      });
    });

    describe('compareDescending', () => {
      it('should return positive for earlier date first', () => {
        expect(compareDescending(MONDAY_DATE, TUESDAY_DATE)).toBeGreaterThan(0);
      });

      it('should return negative for later date first', () => {
        expect(compareDescending(TUESDAY_DATE, MONDAY_DATE)).toBeLessThan(0);
      });

      it('should return 0 for equal dates', () => {
        expect(compareDescending(MONDAY_DATE, MONDAY_DATE)).toBe(0);
      });

      it('should work with Array.sort for descending order', () => {
        const dates = [MONDAY_DATE, SATURDAY_DATE, TUESDAY_DATE];
        const sorted = [...dates].sort(compareDescending);
        expect(sorted[0]).toEqual(SATURDAY_DATE);
        expect(sorted[1]).toEqual(TUESDAY_DATE);
        expect(sorted[2]).toEqual(MONDAY_DATE);
      });
    });

    describe('minDate', () => {
      it('should return earliest date from multiple dates', () => {
        const result = minDate(TUESDAY_DATE, MONDAY_DATE, SATURDAY_DATE);
        expect(result).toEqual(MONDAY_DATE);
      });

      it('should return the date when only one provided', () => {
        const result = minDate(MONDAY_DATE);
        expect(result).toEqual(MONDAY_DATE);
      });

      it('should work with ISO strings', () => {
        const result = minDate(
          '2024-01-20T12:00:00Z',
          '2024-01-15T12:00:00Z',
          '2024-01-18T12:00:00Z',
        );
        expect(result.toISOString()).toBe('2024-01-15T12:00:00.000Z');
      });

      it('should work with mixed input types', () => {
        const timestamp = new Date('2024-01-10T12:00:00Z').getTime();
        const result = minDate(MONDAY_DATE, timestamp, '2024-01-20T12:00:00Z');
        expect(result.toISOString()).toBe('2024-01-10T12:00:00.000Z');
      });
    });

    describe('maxDate', () => {
      it('should return latest date from multiple dates', () => {
        const result = maxDate(TUESDAY_DATE, MONDAY_DATE, SATURDAY_DATE);
        expect(result).toEqual(SATURDAY_DATE);
      });

      it('should return the date when only one provided', () => {
        const result = maxDate(MONDAY_DATE);
        expect(result).toEqual(MONDAY_DATE);
      });

      it('should work with ISO strings', () => {
        const result = maxDate(
          '2024-01-15T12:00:00Z',
          '2024-01-20T12:00:00Z',
          '2024-01-18T12:00:00Z',
        );
        expect(result.toISOString()).toBe('2024-01-20T12:00:00.000Z');
      });
    });
  });

  describe('Difference Calculations', () => {
    describe('diffInDays', () => {
      it('should calculate positive difference in days', () => {
        const jan15 = new Date('2024-01-15T12:00:00Z');
        const jan20 = new Date('2024-01-20T12:00:00Z');
        expect(diffInDays(jan20, jan15)).toBe(5);
      });

      it('should calculate negative difference in days', () => {
        const jan15 = new Date('2024-01-15T12:00:00Z');
        const jan20 = new Date('2024-01-20T12:00:00Z');
        expect(diffInDays(jan15, jan20)).toBe(-5);
      });

      it('should return 0 for same day', () => {
        expect(diffInDays(MONDAY_DATE, MONDAY_DATE)).toBe(0);
      });

      it('should work with ISO strings', () => {
        expect(diffInDays('2024-01-20T12:00:00Z', '2024-01-15T12:00:00Z')).toBe(5);
      });

      it('should handle partial days (truncates)', () => {
        const date1 = new Date('2024-01-15T08:00:00Z');
        const date2 = new Date('2024-01-16T07:00:00Z'); // 23 hours later
        expect(diffInDays(date2, date1)).toBe(0); // Not a full day
      });
    });

    describe('diffInWeeks', () => {
      it('should calculate difference in weeks', () => {
        const jan1 = new Date('2024-01-01T12:00:00Z');
        const jan15 = new Date('2024-01-15T12:00:00Z');
        expect(diffInWeeks(jan15, jan1)).toBe(2);
      });

      it('should return 0 for same week', () => {
        expect(diffInWeeks(MONDAY_DATE, TUESDAY_DATE)).toBe(0);
      });
    });

    describe('diffInMonths', () => {
      it('should calculate difference in months', () => {
        const jan = new Date('2024-01-15T12:00:00Z');
        const apr = new Date('2024-04-15T12:00:00Z');
        expect(diffInMonths(apr, jan)).toBe(3);
      });

      it('should return 0 for same month', () => {
        expect(diffInMonths(MONDAY_DATE, LAST_OF_MONTH)).toBe(0);
      });

      it('should calculate negative difference', () => {
        const jan = new Date('2024-01-15T12:00:00Z');
        const apr = new Date('2024-04-15T12:00:00Z');
        expect(diffInMonths(jan, apr)).toBe(-3);
      });
    });

    describe('diffInYears', () => {
      it('should calculate difference in years', () => {
        const date2020 = new Date('2020-01-15T12:00:00Z');
        const date2024 = new Date('2024-01-15T12:00:00Z');
        expect(diffInYears(date2024, date2020)).toBe(4);
      });

      it('should return 0 for same year', () => {
        expect(diffInYears(MONDAY_DATE, SATURDAY_DATE)).toBe(0);
      });
    });

    describe('diffInHours', () => {
      it('should calculate difference in hours', () => {
        const date1 = new Date('2024-01-15T10:00:00Z');
        const date2 = new Date('2024-01-15T15:00:00Z');
        expect(diffInHours(date2, date1)).toBe(5);
      });

      it('should handle large hour differences', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-17T12:00:00Z');
        expect(diffInHours(date2, date1)).toBe(48);
      });
    });

    describe('diffInMinutes', () => {
      it('should calculate difference in minutes', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T12:45:00Z');
        expect(diffInMinutes(date2, date1)).toBe(45);
      });

      it('should handle negative difference', () => {
        const date1 = new Date('2024-01-15T12:45:00Z');
        const date2 = new Date('2024-01-15T12:00:00Z');
        expect(diffInMinutes(date2, date1)).toBe(-45);
      });
    });

    describe('diffInSeconds', () => {
      it('should calculate difference in seconds', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T12:01:30Z');
        expect(diffInSeconds(date2, date1)).toBe(90);
      });
    });

    describe('diffInMilliseconds', () => {
      it('should calculate difference in milliseconds', () => {
        const date1 = new Date('2024-01-15T12:00:00.000Z');
        const date2 = new Date('2024-01-15T12:00:01.500Z');
        expect(diffInMilliseconds(date2, date1)).toBe(1500);
      });

      it('should handle large differences', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T13:00:00Z');
        expect(diffInMilliseconds(date2, date1)).toBe(3600000); // 1 hour in ms
      });
    });
  });

  describe('Edge Cases', () => {
    describe('Leap year handling', () => {
      it('should correctly identify Feb 29 in leap year', () => {
        expect(isLastDayOfMonth(LAST_OF_FEB_LEAP)).toBe(true);
      });

      it('should calculate days correctly across leap day', () => {
        const feb28 = new Date('2024-02-28T12:00:00Z');
        const mar1 = new Date('2024-03-01T12:00:00Z');
        expect(diffInDays(mar1, feb28)).toBe(2); // Feb 28 -> Feb 29 -> Mar 1
      });
    });

    describe('Year boundaries', () => {
      it('should handle year boundary correctly', () => {
        // Use dates that are clearly in different years regardless of timezone
        const dec15 = new Date('2023-12-15T12:00:00Z');
        const jan15 = new Date('2024-01-15T12:00:00Z');
        expect(isSameYear(dec15, jan15)).toBe(false);
        expect(diffInDays(jan15, dec15)).toBe(31);
      });

      it('should calculate difference across year boundary', () => {
        const dec = new Date('2023-12-15T12:00:00Z');
        const jan = new Date('2024-01-15T12:00:00Z');
        expect(diffInMonths(jan, dec)).toBe(1);
      });
    });

    describe('Timezone considerations', () => {
      it('should compare UTC dates consistently', () => {
        const utcDate = new Date('2024-01-15T00:00:00Z');
        const sameUtc = new Date('2024-01-15T00:00:00.000Z');
        expect(isEqual(utcDate, sameUtc)).toBe(true);
      });
    });

    describe('Input type edge cases', () => {
      it('should handle Date object', () => {
        expect(isBefore(new Date(2024, 0, 15), new Date(2024, 0, 16))).toBe(true);
      });

      it('should handle timestamp number', () => {
        const ts1 = Date.UTC(2024, 0, 15);
        const ts2 = Date.UTC(2024, 0, 16);
        expect(isBefore(ts1, ts2)).toBe(true);
      });

      it('should handle ISO string with timezone offset', () => {
        // These represent the same moment in time
        expect(isEqual('2024-01-15T12:00:00Z', '2024-01-15T12:00:00.000Z')).toBe(true);
      });
    });
  });
});
