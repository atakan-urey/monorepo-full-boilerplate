/**
 * Date Manipulation Functions - Unit Tests
 *
 * Tests for manipulation.ts covering all add, subtract, and set functions
 * with various input types and edge cases.
 */

import {
  addDays,
  addWeeks,
  addMonths,
  addYears,
  addHours,
  addMinutes,
  addSeconds,
  addDuration,
  subDays,
  subWeeks,
  subMonths,
  subYears,
  subHours,
  subMinutes,
  subSeconds,
  subDuration,
  withYear,
  withMonth,
  withDate,
  withHours,
  withMinutes,
  withSeconds,
  withMilliseconds,
  withValues,
} from '../date/manipulation';

// Fixed dates for predictable test results (using UTC)
const FIXED_DATE = new Date('2024-01-15T12:30:45.500Z');
const FIXED_DATE_UTC = '2024-01-15T12:30:45.500Z';

describe('Date Manipulation Functions', () => {
  describe('Add Operations', () => {
    describe('addDays', () => {
      it('should add positive days', () => {
        const result = addDays(FIXED_DATE, 5);
        expect(result.toISOString()).toBe('2024-01-20T12:30:45.500Z');
      });

      it('should add zero days (no change)', () => {
        const result = addDays(FIXED_DATE, 0);
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should handle negative days (subtract)', () => {
        const result = addDays(FIXED_DATE, -5);
        expect(result.toISOString()).toBe('2024-01-10T12:30:45.500Z');
      });

      it('should handle month boundary', () => {
        const result = addDays(FIXED_DATE, 20);
        expect(result.toISOString()).toBe('2024-02-04T12:30:45.500Z');
      });

      it('should handle year boundary', () => {
        const dec31 = new Date('2024-12-31T12:00:00Z');
        const result = addDays(dec31, 1);
        expect(result.getUTCFullYear()).toBe(2025);
        expect(result.getUTCMonth()).toBe(0);
        expect(result.getUTCDate()).toBe(1);
      });

      it('should work with ISO string input', () => {
        const result = addDays('2024-01-15T12:30:45.500Z', 5);
        expect(result.toISOString()).toBe('2024-01-20T12:30:45.500Z');
      });

      it('should work with timestamp input', () => {
        const timestamp = FIXED_DATE.getTime();
        const result = addDays(timestamp, 5);
        expect(result.toISOString()).toBe('2024-01-20T12:30:45.500Z');
      });

      it('should handle leap year', () => {
        const feb28 = new Date('2024-02-28T12:00:00Z');
        const result = addDays(feb28, 1);
        expect(result.getUTCDate()).toBe(29); // 2024 is leap year
      });
    });

    describe('addWeeks', () => {
      it('should add positive weeks', () => {
        const result = addWeeks(FIXED_DATE, 2);
        expect(result.toISOString()).toBe('2024-01-29T12:30:45.500Z');
      });

      it('should add zero weeks (no change)', () => {
        const result = addWeeks(FIXED_DATE, 0);
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should handle negative weeks', () => {
        const result = addWeeks(FIXED_DATE, -1);
        expect(result.toISOString()).toBe('2024-01-08T12:30:45.500Z');
      });

      it('should handle month boundary', () => {
        const result = addWeeks(FIXED_DATE, 3);
        expect(result.getUTCMonth()).toBe(1); // February
      });
    });

    describe('addMonths', () => {
      it('should add positive months', () => {
        const result = addMonths(FIXED_DATE, 3);
        expect(result.toISOString()).toBe('2024-04-15T12:30:45.500Z');
      });

      it('should add zero months (no change)', () => {
        const result = addMonths(FIXED_DATE, 0);
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should handle negative months', () => {
        const result = addMonths(FIXED_DATE, -2);
        expect(result.toISOString()).toBe('2023-11-15T12:30:45.500Z');
      });

      it('should handle year boundary', () => {
        const result = addMonths(FIXED_DATE, 12);
        expect(result.getUTCFullYear()).toBe(2025);
        expect(result.getUTCMonth()).toBe(0);
      });

      it('should handle end-of-month clamping', () => {
        // Jan 31 + 1 month = Feb 29 (leap year 2024)
        const jan31 = new Date('2024-01-31T12:00:00Z');
        const result = addMonths(jan31, 1);
        expect(result.getUTCDate()).toBe(29);
      });

      it('should handle end-of-month clamping in non-leap year', () => {
        // Jan 31, 2023 + 1 month = Feb 28 (not leap year)
        const jan31 = new Date('2023-01-31T12:00:00Z');
        const result = addMonths(jan31, 1);
        expect(result.getUTCDate()).toBe(28);
      });
    });

    describe('addYears', () => {
      it('should add positive years', () => {
        const result = addYears(FIXED_DATE, 5);
        expect(result.getUTCFullYear()).toBe(2029);
      });

      it('should add zero years (no change)', () => {
        const result = addYears(FIXED_DATE, 0);
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should handle negative years', () => {
        const result = addYears(FIXED_DATE, -10);
        expect(result.getUTCFullYear()).toBe(2014);
      });

      it('should handle Feb 29 leap year to non-leap year', () => {
        const feb29 = new Date('2024-02-29T12:00:00Z');
        const result = addYears(feb29, 1);
        expect(result.getUTCDate()).toBe(28); // 2025 is not leap year
      });
    });

    describe('addHours', () => {
      it('should add positive hours', () => {
        const result = addHours(FIXED_DATE, 5);
        expect(result.toISOString()).toBe('2024-01-15T17:30:45.500Z');
      });

      it('should handle day boundary', () => {
        const result = addHours(FIXED_DATE, 15);
        expect(result.getUTCDate()).toBe(16);
        expect(result.getUTCHours()).toBe(3);
      });

      it('should handle negative hours', () => {
        const result = addHours(FIXED_DATE, -5);
        expect(result.toISOString()).toBe('2024-01-15T07:30:45.500Z');
      });

      it('should handle large hour values', () => {
        const result = addHours(FIXED_DATE, 48);
        expect(result.getUTCDate()).toBe(17);
      });
    });

    describe('addMinutes', () => {
      it('should add positive minutes', () => {
        const result = addMinutes(FIXED_DATE, 30);
        expect(result.toISOString()).toBe('2024-01-15T13:00:45.500Z');
      });

      it('should handle hour boundary', () => {
        const result = addMinutes(FIXED_DATE, 45);
        expect(result.getUTCHours()).toBe(13);
        expect(result.getUTCMinutes()).toBe(15);
      });

      it('should handle negative minutes', () => {
        const result = addMinutes(FIXED_DATE, -30);
        expect(result.toISOString()).toBe('2024-01-15T12:00:45.500Z');
      });
    });

    describe('addSeconds', () => {
      it('should add positive seconds', () => {
        const result = addSeconds(FIXED_DATE, 30);
        expect(result.toISOString()).toBe('2024-01-15T12:31:15.500Z');
      });

      it('should handle minute boundary', () => {
        const result = addSeconds(FIXED_DATE, 20);
        expect(result.getUTCMinutes()).toBe(31);
        expect(result.getUTCSeconds()).toBe(5);
      });

      it('should handle negative seconds', () => {
        const result = addSeconds(FIXED_DATE, -45);
        expect(result.toISOString()).toBe('2024-01-15T12:30:00.500Z');
      });
    });

    describe('addDuration', () => {
      it('should add complete duration', () => {
        const result = addDuration(FIXED_DATE, {
          years: 1,
          months: 2,
          days: 3,
          hours: 4,
          minutes: 5,
          seconds: 6,
        });
        expect(result.getUTCFullYear()).toBe(2025);
        expect(result.getUTCMonth()).toBe(2); // March (0-indexed)
        expect(result.getUTCDate()).toBe(18);
        expect(result.getUTCHours()).toBe(16);
        expect(result.getUTCMinutes()).toBe(35);
        expect(result.getUTCSeconds()).toBe(51);
      });

      it('should add partial duration', () => {
        const result = addDuration(FIXED_DATE, { days: 5, hours: 2 });
        expect(result.toISOString()).toBe('2024-01-20T14:30:45.500Z');
      });

      it('should handle empty duration (no change)', () => {
        const result = addDuration(FIXED_DATE, {});
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should handle weeks in duration', () => {
        const result = addDuration(FIXED_DATE, { weeks: 2 });
        expect(result.getUTCDate()).toBe(29);
      });
    });
  });

  describe('Subtract Operations', () => {
    describe('subDays', () => {
      it('should subtract positive days', () => {
        const result = subDays(FIXED_DATE, 5);
        expect(result.toISOString()).toBe('2024-01-10T12:30:45.500Z');
      });

      it('should subtract zero days (no change)', () => {
        const result = subDays(FIXED_DATE, 0);
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should handle negative days (add)', () => {
        const result = subDays(FIXED_DATE, -5);
        expect(result.toISOString()).toBe('2024-01-20T12:30:45.500Z');
      });

      it('should handle month boundary', () => {
        const result = subDays(FIXED_DATE, 20);
        expect(result.getUTCMonth()).toBe(11); // December
        expect(result.getUTCFullYear()).toBe(2023);
      });

      it('should work with ISO string input', () => {
        const result = subDays('2024-01-15T12:30:45.500Z', 5);
        expect(result.toISOString()).toBe('2024-01-10T12:30:45.500Z');
      });
    });

    describe('subWeeks', () => {
      it('should subtract positive weeks', () => {
        const result = subWeeks(FIXED_DATE, 2);
        expect(result.toISOString()).toBe('2024-01-01T12:30:45.500Z');
      });

      it('should handle negative weeks', () => {
        const result = subWeeks(FIXED_DATE, -1);
        expect(result.toISOString()).toBe('2024-01-22T12:30:45.500Z');
      });
    });

    describe('subMonths', () => {
      it('should subtract positive months', () => {
        const result = subMonths(FIXED_DATE, 3);
        expect(result.toISOString()).toBe('2023-10-15T12:30:45.500Z');
      });

      it('should handle year boundary', () => {
        const result = subMonths(FIXED_DATE, 2);
        expect(result.getUTCFullYear()).toBe(2023);
        expect(result.getUTCMonth()).toBe(10); // November
      });

      it('should handle end-of-month clamping', () => {
        // Mar 31 - 1 month = Feb 29 (leap year)
        const mar31 = new Date('2024-03-31T12:00:00Z');
        const result = subMonths(mar31, 1);
        expect(result.getUTCDate()).toBe(29);
      });
    });

    describe('subYears', () => {
      it('should subtract positive years', () => {
        const result = subYears(FIXED_DATE, 5);
        expect(result.getUTCFullYear()).toBe(2019);
      });

      it('should handle negative years', () => {
        const result = subYears(FIXED_DATE, -3);
        expect(result.getUTCFullYear()).toBe(2027);
      });

      it('should handle Feb 29 leap year to non-leap year', () => {
        const feb29 = new Date('2024-02-29T12:00:00Z');
        const result = subYears(feb29, 1);
        expect(result.getUTCDate()).toBe(28);
      });
    });

    describe('subHours', () => {
      it('should subtract positive hours', () => {
        const result = subHours(FIXED_DATE, 5);
        expect(result.toISOString()).toBe('2024-01-15T07:30:45.500Z');
      });

      it('should handle day boundary', () => {
        const result = subHours(FIXED_DATE, 15);
        expect(result.getUTCDate()).toBe(14);
        expect(result.getUTCHours()).toBe(21);
      });
    });

    describe('subMinutes', () => {
      it('should subtract positive minutes', () => {
        const result = subMinutes(FIXED_DATE, 30);
        expect(result.toISOString()).toBe('2024-01-15T12:00:45.500Z');
      });

      it('should handle hour boundary', () => {
        const result = subMinutes(FIXED_DATE, 45);
        expect(result.getUTCHours()).toBe(11);
        expect(result.getUTCMinutes()).toBe(45);
      });
    });

    describe('subSeconds', () => {
      it('should subtract positive seconds', () => {
        const result = subSeconds(FIXED_DATE, 45);
        expect(result.toISOString()).toBe('2024-01-15T12:30:00.500Z');
      });

      it('should handle minute boundary', () => {
        const result = subSeconds(FIXED_DATE, 50);
        expect(result.getUTCMinutes()).toBe(29);
        expect(result.getUTCSeconds()).toBe(55);
      });
    });

    describe('subDuration', () => {
      it('should subtract complete duration', () => {
        const result = subDuration(FIXED_DATE, {
          years: 1,
          months: 1,
          days: 1,
          hours: 1,
          minutes: 1,
          seconds: 1,
        });
        expect(result.getUTCFullYear()).toBe(2022);
        expect(result.getUTCMonth()).toBe(11); // December
        expect(result.getUTCDate()).toBe(14);
        expect(result.getUTCHours()).toBe(11);
        expect(result.getUTCMinutes()).toBe(29);
        expect(result.getUTCSeconds()).toBe(44);
      });

      it('should subtract partial duration', () => {
        const result = subDuration(FIXED_DATE, { days: 5, hours: 2 });
        expect(result.toISOString()).toBe('2024-01-10T10:30:45.500Z');
      });

      it('should handle empty duration (no change)', () => {
        const result = subDuration(FIXED_DATE, {});
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });
    });
  });

  describe('Set Operations', () => {
    describe('withYear', () => {
      it('should set year', () => {
        const result = withYear(FIXED_DATE, 2030);
        expect(result.getFullYear()).toBe(2030);
        // Original month and date should be preserved
        expect(result.getMonth()).toBe(0);
        expect(result.getDate()).toBe(15);
      });

      it('should handle Feb 29 when changing to non-leap year', () => {
        const feb29 = new Date('2024-02-29T12:00:00Z');
        const result = withYear(feb29, 2023);
        // date-fns clamps to the last valid date
        expect(result.getDate()).toBeLessThanOrEqual(29);
      });

      it('should work with ISO string input', () => {
        const result = withYear('2024-01-15T12:30:45.500Z', 2025);
        expect(result.getFullYear()).toBe(2025);
      });
    });

    describe('withMonth', () => {
      it('should set month (0-indexed)', () => {
        const result = withMonth(FIXED_DATE, 5); // June
        expect(result.getMonth()).toBe(5);
        expect(result.getDate()).toBe(15);
      });

      it('should handle end-of-month clamping', () => {
        const jan31 = new Date('2024-01-31T12:00:00Z');
        const result = withMonth(jan31, 1); // February
        // Should clamp to Feb 29 (leap year)
        expect(result.getMonth()).toBe(1);
        expect(result.getDate()).toBeLessThanOrEqual(29);
      });

      it('should handle month 0 (January)', () => {
        const result = withMonth(new Date('2024-06-15T12:00:00Z'), 0);
        expect(result.getMonth()).toBe(0);
      });

      it('should handle month 11 (December)', () => {
        const result = withMonth(FIXED_DATE, 11);
        expect(result.getMonth()).toBe(11);
      });
    });

    describe('withDate', () => {
      it('should set day of month', () => {
        const result = withDate(FIXED_DATE, 25);
        expect(result.getDate()).toBe(25);
        expect(result.getMonth()).toBe(0);
      });

      it('should set day 1', () => {
        const result = withDate(FIXED_DATE, 1);
        expect(result.getDate()).toBe(1);
      });

      it('should set last day of month', () => {
        const result = withDate(FIXED_DATE, 31);
        expect(result.getDate()).toBe(31);
      });

      it('should handle overflow (rolls to next month)', () => {
        // Setting day 31 in February
        const feb = new Date('2024-02-15T12:00:00Z');
        const result = withDate(feb, 31);
        // Expect overflow to March
        expect(result.getMonth()).toBe(2); // March
      });
    });

    describe('withHours', () => {
      it('should set hours', () => {
        const result = withHours(FIXED_DATE, 18);
        expect(result.getHours()).toBe(18);
        expect(result.getMinutes()).toBe(30);
      });

      it('should set hours to 0', () => {
        const result = withHours(FIXED_DATE, 0);
        expect(result.getHours()).toBe(0);
      });

      it('should set hours to 23', () => {
        const result = withHours(FIXED_DATE, 23);
        expect(result.getHours()).toBe(23);
      });
    });

    describe('withMinutes', () => {
      it('should set minutes', () => {
        const result = withMinutes(FIXED_DATE, 45);
        expect(result.getMinutes()).toBe(45);
      });

      it('should set minutes to 0', () => {
        const result = withMinutes(FIXED_DATE, 0);
        expect(result.getMinutes()).toBe(0);
      });

      it('should set minutes to 59', () => {
        const result = withMinutes(FIXED_DATE, 59);
        expect(result.getMinutes()).toBe(59);
      });
    });

    describe('withSeconds', () => {
      it('should set seconds', () => {
        const result = withSeconds(FIXED_DATE, 30);
        expect(result.getSeconds()).toBe(30);
      });

      it('should set seconds to 0', () => {
        const result = withSeconds(FIXED_DATE, 0);
        expect(result.getSeconds()).toBe(0);
      });

      it('should set seconds to 59', () => {
        const result = withSeconds(FIXED_DATE, 59);
        expect(result.getSeconds()).toBe(59);
      });
    });

    describe('withMilliseconds', () => {
      it('should set milliseconds', () => {
        const result = withMilliseconds(FIXED_DATE, 999);
        expect(result.getMilliseconds()).toBe(999);
      });

      it('should set milliseconds to 0', () => {
        const result = withMilliseconds(FIXED_DATE, 0);
        expect(result.getMilliseconds()).toBe(0);
      });
    });

    describe('withValues', () => {
      it('should set multiple values at once', () => {
        const result = withValues(FIXED_DATE, {
          year: 2025,
          month: 5, // June
          date: 20,
          hours: 18,
          minutes: 30,
          seconds: 0,
          milliseconds: 0,
        });
        expect(result.getFullYear()).toBe(2025);
        expect(result.getMonth()).toBe(5);
        expect(result.getDate()).toBe(20);
        expect(result.getHours()).toBe(18);
        expect(result.getMinutes()).toBe(30);
        expect(result.getSeconds()).toBe(0);
        expect(result.getMilliseconds()).toBe(0);
      });

      it('should set only specified values', () => {
        const result = withValues(FIXED_DATE, { year: 2030, hours: 0 });
        expect(result.getFullYear()).toBe(2030);
        expect(result.getHours()).toBe(0);
        // Month should stay same
        expect(result.getMonth()).toBe(0);
      });

      it('should handle empty values (no change)', () => {
        const result = withValues(FIXED_DATE, {});
        expect(result.toISOString()).toBe(FIXED_DATE_UTC);
      });

      it('should set start of day', () => {
        const result = withValues(FIXED_DATE, {
          hours: 0,
          minutes: 0,
          seconds: 0,
          milliseconds: 0,
        });
        expect(result.getHours()).toBe(0);
        expect(result.getMinutes()).toBe(0);
        expect(result.getSeconds()).toBe(0);
        expect(result.getMilliseconds()).toBe(0);
      });

      it('should set end of day', () => {
        const result = withValues(FIXED_DATE, {
          hours: 23,
          minutes: 59,
          seconds: 59,
          milliseconds: 999,
        });
        expect(result.getHours()).toBe(23);
        expect(result.getMinutes()).toBe(59);
        expect(result.getSeconds()).toBe(59);
        expect(result.getMilliseconds()).toBe(999);
      });

      it('should work with ISO string input', () => {
        const result = withValues('2024-01-15T12:30:45.500Z', { year: 2025 });
        expect(result.getFullYear()).toBe(2025);
      });
    });
  });

  describe('Edge Cases', () => {
    describe('Immutability', () => {
      it('addDays should not mutate original date', () => {
        const original = new Date('2024-01-15T12:00:00Z');
        const originalTime = original.getTime();
        addDays(original, 5);
        expect(original.getTime()).toBe(originalTime);
      });

      it('subMonths should not mutate original date', () => {
        const original = new Date('2024-01-15T12:00:00Z');
        const originalTime = original.getTime();
        subMonths(original, 3);
        expect(original.getTime()).toBe(originalTime);
      });

      it('withValues should not mutate original date', () => {
        const original = new Date('2024-01-15T12:00:00Z');
        const originalTime = original.getTime();
        withValues(original, { year: 2030 });
        expect(original.getTime()).toBe(originalTime);
      });
    });

    describe('Chaining operations', () => {
      it('should support chaining multiple add operations', () => {
        const result = addHours(addDays(addMonths(FIXED_DATE, 1), 5), 3);
        expect(result.getUTCMonth()).toBe(1); // February
        expect(result.getUTCDate()).toBe(20);
        expect(result.getUTCHours()).toBe(15);
      });

      it('should support chaining multiple sub operations', () => {
        const result = subHours(subDays(subMonths(FIXED_DATE, 1), 5), 3);
        expect(result.getUTCMonth()).toBe(11); // December 2023
        expect(result.getUTCDate()).toBe(10);
        expect(result.getUTCHours()).toBe(9);
      });
    });

    describe('Large values', () => {
      it('should handle adding many days', () => {
        const result = addDays(FIXED_DATE, 365);
        expect(result.getUTCFullYear()).toBe(2025);
      });

      it('should handle adding many hours', () => {
        const result = addHours(FIXED_DATE, 1000);
        expect(result.getUTCFullYear()).toBe(2024);
        // ~41 days from Jan 15 = around Feb 25
        expect(result.getUTCMonth()).toBeGreaterThanOrEqual(1);
      });

      it('should handle subtracting many months', () => {
        const result = subMonths(FIXED_DATE, 24);
        expect(result.getUTCFullYear()).toBe(2022);
        expect(result.getUTCMonth()).toBe(0);
      });
    });

    describe('Zero and negative amounts', () => {
      it('addDays with 0 should return equivalent date', () => {
        const result = addDays(FIXED_DATE, 0);
        expect(result.getTime()).toBe(FIXED_DATE.getTime());
      });

      it('addMonths with negative value should subtract', () => {
        const result = addMonths(FIXED_DATE, -3);
        expect(result.getUTCMonth()).toBe(9); // October 2023
      });

      it('subDays with negative value should add', () => {
        const result = subDays(FIXED_DATE, -5);
        expect(result.getUTCDate()).toBe(20);
      });
    });

    describe('Leap year scenarios', () => {
      it('should handle Feb 28 -> Feb 29 in leap year', () => {
        const feb28 = new Date('2024-02-28T12:00:00Z');
        const result = addDays(feb28, 1);
        expect(result.getUTCDate()).toBe(29);
        expect(result.getUTCMonth()).toBe(1); // February
      });

      it('should handle Feb 29 -> Mar 1 in leap year', () => {
        const feb29 = new Date('2024-02-29T12:00:00Z');
        const result = addDays(feb29, 1);
        expect(result.getUTCDate()).toBe(1);
        expect(result.getUTCMonth()).toBe(2); // March
      });

      it('should handle adding year from Feb 29 to non-leap year', () => {
        const feb29 = new Date('2024-02-29T12:00:00Z');
        const result = addYears(feb29, 1);
        expect(result.getUTCDate()).toBe(28); // Clamped to Feb 28
        expect(result.getUTCFullYear()).toBe(2025);
      });
    });

    describe('Input type handling', () => {
      it('should accept Date object', () => {
        const result = addDays(new Date(Date.UTC(2024, 0, 15, 12, 0, 0)), 1);
        expect(result.getUTCDate()).toBe(16);
      });

      it('should accept ISO string', () => {
        const result = addDays('2024-01-15T12:00:00Z', 1);
        expect(result.getUTCDate()).toBe(16);
      });

      it('should accept timestamp number', () => {
        const timestamp = Date.UTC(2024, 0, 15, 12, 0, 0);
        const result = addDays(timestamp, 1);
        expect(result.getUTCDate()).toBe(16);
      });
    });
  });
});
