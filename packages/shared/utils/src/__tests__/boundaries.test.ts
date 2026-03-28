/**
 * Date Boundary Functions - Unit Tests
 *
 * Tests for boundaries.ts covering startOf, endOf, and convenience aliases.
 */

import {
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
} from '../date/boundaries';

// Fixed dates for predictable test results
const FIXED_DATE = new Date('2024-01-15T12:30:45.500Z');

describe('Date Boundary Functions', () => {
  describe('startOf', () => {
    describe('day', () => {
      it('should return start of day', () => {
        const result = startOf(FIXED_DATE, 'day');
        expect(result.getHours()).toBe(0);
        expect(result.getMinutes()).toBe(0);
        expect(result.getSeconds()).toBe(0);
        expect(result.getMilliseconds()).toBe(0);
      });

      it('should preserve the date', () => {
        const result = startOf(FIXED_DATE, 'day');
        expect(result.getDate()).toBe(15);
        expect(result.getMonth()).toBe(0);
        expect(result.getFullYear()).toBe(2024);
      });
    });

    describe('week', () => {
      it('should return start of week', () => {
        const result = startOf(FIXED_DATE, 'week');
        expect(result.getHours()).toBe(0);
        expect(result.getMinutes()).toBe(0);
        expect(result.getSeconds()).toBe(0);
      });

      it('should return start of week with Turkish locale', () => {
        const result = startOf(FIXED_DATE, 'week', 'tr');
        // Turkish locale starts week on Monday
        expect(result instanceof Date).toBe(true);
      });

      it('should return start of week with English locale', () => {
        const result = startOf(FIXED_DATE, 'week', 'en');
        // English (US) locale starts week on Sunday
        expect(result instanceof Date).toBe(true);
      });
    });

    describe('month', () => {
      it('should return start of month', () => {
        const result = startOf(FIXED_DATE, 'month');
        expect(result.getDate()).toBe(1);
        expect(result.getHours()).toBe(0);
        expect(result.getMinutes()).toBe(0);
      });

      it('should preserve year and month', () => {
        const result = startOf(FIXED_DATE, 'month');
        expect(result.getMonth()).toBe(0);
        expect(result.getFullYear()).toBe(2024);
      });
    });

    describe('quarter', () => {
      it('should return start of Q1 for January', () => {
        const result = startOf(FIXED_DATE, 'quarter');
        expect(result.getMonth()).toBe(0); // January
        expect(result.getDate()).toBe(1);
      });

      it('should return start of Q2 for April', () => {
        const april = new Date('2024-04-15T12:00:00Z');
        const result = startOf(april, 'quarter');
        expect(result.getMonth()).toBe(3); // April
        expect(result.getDate()).toBe(1);
      });

      it('should return start of Q3 for July', () => {
        const july = new Date('2024-07-15T12:00:00Z');
        const result = startOf(july, 'quarter');
        expect(result.getMonth()).toBe(6); // July
      });

      it('should return start of Q4 for October', () => {
        const october = new Date('2024-10-15T12:00:00Z');
        const result = startOf(october, 'quarter');
        expect(result.getMonth()).toBe(9); // October
      });
    });

    describe('year', () => {
      it('should return start of year', () => {
        const result = startOf(FIXED_DATE, 'year');
        expect(result.getMonth()).toBe(0);
        expect(result.getDate()).toBe(1);
        expect(result.getHours()).toBe(0);
      });

      it('should preserve year', () => {
        const result = startOf(FIXED_DATE, 'year');
        expect(result.getFullYear()).toBe(2024);
      });
    });

    describe('hour', () => {
      it('should return start of hour', () => {
        const result = startOf(FIXED_DATE, 'hour');
        expect(result.getMinutes()).toBe(0);
        expect(result.getSeconds()).toBe(0);
        expect(result.getMilliseconds()).toBe(0);
      });
    });

    describe('minute', () => {
      it('should return start of minute', () => {
        const result = startOf(FIXED_DATE, 'minute');
        expect(result.getSeconds()).toBe(0);
        expect(result.getMilliseconds()).toBe(0);
      });
    });

    describe('second', () => {
      it('should return start of second', () => {
        const result = startOf(FIXED_DATE, 'second');
        expect(result.getMilliseconds()).toBe(0);
      });
    });

    describe('with different input types', () => {
      it('should accept ISO string', () => {
        const result = startOf('2024-01-15T12:30:45.500Z', 'day');
        expect(result.getHours()).toBe(0);
      });

      it('should accept timestamp', () => {
        const result = startOf(FIXED_DATE.getTime(), 'day');
        expect(result.getHours()).toBe(0);
      });
    });
  });

  describe('endOf', () => {
    describe('day', () => {
      it('should return end of day', () => {
        const result = endOf(FIXED_DATE, 'day');
        expect(result.getHours()).toBe(23);
        expect(result.getMinutes()).toBe(59);
        expect(result.getSeconds()).toBe(59);
        expect(result.getMilliseconds()).toBe(999);
      });

      it('should preserve the date', () => {
        const result = endOf(FIXED_DATE, 'day');
        expect(result.getDate()).toBe(15);
      });
    });

    describe('week', () => {
      it('should return end of week', () => {
        const result = endOf(FIXED_DATE, 'week');
        expect(result.getHours()).toBe(23);
        expect(result.getMinutes()).toBe(59);
        expect(result.getSeconds()).toBe(59);
      });

      it('should work with Turkish locale', () => {
        const result = endOf(FIXED_DATE, 'week', 'tr');
        expect(result instanceof Date).toBe(true);
      });

      it('should work with English locale', () => {
        const result = endOf(FIXED_DATE, 'week', 'en');
        expect(result instanceof Date).toBe(true);
      });
    });

    describe('month', () => {
      it('should return end of month', () => {
        const result = endOf(FIXED_DATE, 'month');
        expect(result.getDate()).toBe(31); // January has 31 days
        expect(result.getHours()).toBe(23);
        expect(result.getMinutes()).toBe(59);
      });

      it('should handle February in leap year', () => {
        const feb = new Date('2024-02-15T12:00:00Z');
        const result = endOf(feb, 'month');
        expect(result.getDate()).toBe(29); // 2024 is leap year
      });

      it('should handle February in non-leap year', () => {
        const feb = new Date('2023-02-15T12:00:00Z');
        const result = endOf(feb, 'month');
        expect(result.getDate()).toBe(28);
      });
    });

    describe('quarter', () => {
      it('should return end of Q1 for January', () => {
        const result = endOf(FIXED_DATE, 'quarter');
        expect(result.getMonth()).toBe(2); // March
        expect(result.getDate()).toBe(31);
      });

      it('should return end of Q2 for April', () => {
        const april = new Date('2024-04-15T12:00:00Z');
        const result = endOf(april, 'quarter');
        expect(result.getMonth()).toBe(5); // June
        expect(result.getDate()).toBe(30);
      });
    });

    describe('year', () => {
      it('should return end of year', () => {
        const result = endOf(FIXED_DATE, 'year');
        expect(result.getMonth()).toBe(11); // December
        expect(result.getDate()).toBe(31);
        expect(result.getHours()).toBe(23);
        expect(result.getMinutes()).toBe(59);
      });
    });

    describe('hour', () => {
      it('should return end of hour', () => {
        const result = endOf(FIXED_DATE, 'hour');
        expect(result.getMinutes()).toBe(59);
        expect(result.getSeconds()).toBe(59);
        expect(result.getMilliseconds()).toBe(999);
      });
    });

    describe('minute', () => {
      it('should return end of minute', () => {
        const result = endOf(FIXED_DATE, 'minute');
        expect(result.getSeconds()).toBe(59);
        expect(result.getMilliseconds()).toBe(999);
      });
    });

    describe('second', () => {
      it('should return end of second', () => {
        const result = endOf(FIXED_DATE, 'second');
        expect(result.getMilliseconds()).toBe(999);
      });
    });
  });

  describe('Convenience Aliases', () => {
    describe('startOfDayFn', () => {
      it('should return start of day', () => {
        const result = startOfDayFn(FIXED_DATE);
        expect(result.getHours()).toBe(0);
        expect(result.getMinutes()).toBe(0);
        expect(result.getSeconds()).toBe(0);
      });

      it('should work with ISO string', () => {
        const result = startOfDayFn('2024-01-15T12:30:45.500Z');
        expect(result.getHours()).toBe(0);
      });
    });

    describe('endOfDayFn', () => {
      it('should return end of day', () => {
        const result = endOfDayFn(FIXED_DATE);
        expect(result.getHours()).toBe(23);
        expect(result.getMinutes()).toBe(59);
        expect(result.getSeconds()).toBe(59);
      });
    });

    describe('startOfWeek', () => {
      it('should return start of week with default locale', () => {
        const result = startOfWeek(FIXED_DATE);
        expect(result instanceof Date).toBe(true);
        expect(result.getHours()).toBe(0);
      });

      it('should work with Turkish locale', () => {
        const result = startOfWeek(FIXED_DATE, 'tr');
        expect(result instanceof Date).toBe(true);
      });

      it('should work with English locale', () => {
        const result = startOfWeek(FIXED_DATE, 'en');
        expect(result instanceof Date).toBe(true);
      });
    });

    describe('endOfWeek', () => {
      it('should return end of week with default locale', () => {
        const result = endOfWeek(FIXED_DATE);
        expect(result instanceof Date).toBe(true);
        expect(result.getHours()).toBe(23);
      });

      it('should work with locale parameter', () => {
        const result = endOfWeek(FIXED_DATE, 'en');
        expect(result instanceof Date).toBe(true);
      });
    });

    describe('startOfMonthFn', () => {
      it('should return start of month', () => {
        const result = startOfMonthFn(FIXED_DATE);
        expect(result.getDate()).toBe(1);
        expect(result.getHours()).toBe(0);
      });
    });

    describe('endOfMonthFn', () => {
      it('should return end of month', () => {
        const result = endOfMonthFn(FIXED_DATE);
        expect(result.getDate()).toBe(31);
        expect(result.getHours()).toBe(23);
      });
    });

    describe('startOfYearFn', () => {
      it('should return start of year', () => {
        const result = startOfYearFn(FIXED_DATE);
        expect(result.getMonth()).toBe(0);
        expect(result.getDate()).toBe(1);
        expect(result.getHours()).toBe(0);
      });
    });

    describe('endOfYearFn', () => {
      it('should return end of year', () => {
        const result = endOfYearFn(FIXED_DATE);
        expect(result.getMonth()).toBe(11);
        expect(result.getDate()).toBe(31);
        expect(result.getHours()).toBe(23);
      });
    });
  });

  describe('Re-exported functions from date-fns', () => {
    it('startOfDay should work', () => {
      const result = startOfDay(FIXED_DATE);
      expect(result.getHours()).toBe(0);
    });

    it('endOfDay should work', () => {
      const result = endOfDay(FIXED_DATE);
      expect(result.getHours()).toBe(23);
    });

    it('startOfMonth should work', () => {
      const result = startOfMonth(FIXED_DATE);
      expect(result.getDate()).toBe(1);
    });

    it('endOfMonth should work', () => {
      const result = endOfMonth(FIXED_DATE);
      expect(result.getDate()).toBe(31);
    });

    it('startOfQuarter should work', () => {
      const result = startOfQuarter(FIXED_DATE);
      expect(result.getMonth()).toBe(0);
    });

    it('endOfQuarter should work', () => {
      const result = endOfQuarter(FIXED_DATE);
      expect(result.getMonth()).toBe(2);
    });

    it('startOfYear should work', () => {
      const result = startOfYear(FIXED_DATE);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(1);
    });

    it('endOfYear should work', () => {
      const result = endOfYear(FIXED_DATE);
      expect(result.getMonth()).toBe(11);
      expect(result.getDate()).toBe(31);
    });

    it('startOfHour should work', () => {
      const result = startOfHour(FIXED_DATE);
      expect(result.getMinutes()).toBe(0);
    });

    it('endOfHour should work', () => {
      const result = endOfHour(FIXED_DATE);
      expect(result.getMinutes()).toBe(59);
    });

    it('startOfMinute should work', () => {
      const result = startOfMinute(FIXED_DATE);
      expect(result.getSeconds()).toBe(0);
    });

    it('endOfMinute should work', () => {
      const result = endOfMinute(FIXED_DATE);
      expect(result.getSeconds()).toBe(59);
    });

    it('startOfSecond should work', () => {
      const result = startOfSecond(FIXED_DATE);
      expect(result.getMilliseconds()).toBe(0);
    });

    it('endOfSecond should work', () => {
      const result = endOfSecond(FIXED_DATE);
      expect(result.getMilliseconds()).toBe(999);
    });
  });
});
