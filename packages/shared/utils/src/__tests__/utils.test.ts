/**
 * Date Utility Functions - Unit Tests
 *
 * Tests for utils.ts covering toDate, parsing, validation, getters, and utility functions.
 */

import {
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
} from '../date/utils';

// Fixed dates for predictable test results
const FIXED_DATE = new Date('2024-01-15T12:30:45.500Z');
// const FIXED_DATE_UTC = '2024-01-15T12:30:45.500Z'; // Used for reference/documentation

describe('Date Utility Functions', () => {
  describe('toDate', () => {
    describe('Date input', () => {
      it('should return same Date object', () => {
        const date = new Date('2024-01-15T12:00:00Z');
        const result = toDate(date);
        expect(result).toBe(date);
      });
    });

    describe('String input', () => {
      it('should parse ISO 8601 string', () => {
        const result = toDate('2024-01-15T12:30:45.000Z');
        expect(result.toISOString()).toBe('2024-01-15T12:30:45.000Z');
      });

      it('should parse ISO date only string', () => {
        const result = toDate('2024-01-15');
        expect(result.getFullYear()).toBe(2024);
        expect(result.getMonth()).toBe(0);
        expect(result.getDate()).toBe(15);
      });

      it('should parse ISO string with timezone offset', () => {
        const result = toDate('2024-01-15T12:00:00+03:00');
        expect(result instanceof Date).toBe(true);
        expect(result.getTime()).toBe(new Date('2024-01-15T09:00:00Z').getTime());
      });

      it('should parse non-ISO string via Date constructor fallback', () => {
        const result = toDate('Jan 15, 2024');
        expect(result.getFullYear()).toBe(2024);
        expect(result.getMonth()).toBe(0);
        expect(result.getDate()).toBe(15);
      });
    });

    describe('Number input (timestamp)', () => {
      it('should convert Unix timestamp (milliseconds)', () => {
        const timestamp = new Date('2024-01-15T12:00:00Z').getTime();
        const result = toDate(timestamp);
        expect(result.toISOString()).toBe('2024-01-15T12:00:00.000Z');
      });

      it('should handle timestamp 0 (Unix epoch)', () => {
        const result = toDate(0);
        expect(result.toISOString()).toBe('1970-01-01T00:00:00.000Z');
      });

      it('should handle negative timestamp (before epoch)', () => {
        const result = toDate(-86400000); // 1 day before epoch
        expect(result.toISOString()).toBe('1969-12-31T00:00:00.000Z');
      });
    });
  });

  describe('isValidDate', () => {
    describe('Valid dates', () => {
      it('should return true for valid Date object', () => {
        expect(isValidDate(new Date('2024-01-15'))).toBe(true);
      });

      it('should return true for current date', () => {
        expect(isValidDate(new Date())).toBe(true);
      });

      it('should return true for valid ISO string', () => {
        expect(isValidDate('2024-01-15T12:00:00Z')).toBe(true);
      });

      it('should return true for valid timestamp', () => {
        expect(isValidDate(Date.now())).toBe(true);
      });

      it('should return true for date-only string', () => {
        expect(isValidDate('2024-01-15')).toBe(true);
      });
    });

    describe('Invalid dates', () => {
      it('should return false for Invalid Date', () => {
        expect(isValidDate(new Date('invalid'))).toBe(false);
      });

      it('should return false for invalid string', () => {
        expect(isValidDate('not-a-date')).toBe(false);
      });

      it('should return false for null', () => {
        expect(isValidDate(null)).toBe(false);
      });

      it('should return false for undefined', () => {
        expect(isValidDate(undefined)).toBe(false);
      });

      it('should return false for object', () => {
        expect(isValidDate({})).toBe(false);
      });

      it('should return false for array', () => {
        expect(isValidDate([])).toBe(false);
      });

      it('should return false for boolean', () => {
        expect(isValidDate(true)).toBe(false);
        expect(isValidDate(false)).toBe(false);
      });
    });
  });

  describe('parseDate', () => {
    it('should parse date with specific format', () => {
      const result = parseDate('15/01/2024', 'dd/MM/yyyy');
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
    });

    it('should parse date with different format', () => {
      const result = parseDate('2024-01-15', 'yyyy-MM-dd');
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
    });

    it('should parse date-time format', () => {
      const result = parseDate('15/01/2024 14:30', 'dd/MM/yyyy HH:mm');
      expect(result.getFullYear()).toBe(2024);
      expect(result.getHours()).toBe(14);
      expect(result.getMinutes()).toBe(30);
    });

    it('should use reference date for missing parts', () => {
      const refDate = new Date('2024-06-15T10:30:00Z');
      const result = parseDate('25', 'dd', refDate);
      expect(result.getDate()).toBe(25);
      expect(result.getMonth()).toBe(refDate.getMonth());
      expect(result.getFullYear()).toBe(refDate.getFullYear());
    });

    it('should parse with English locale', () => {
      const result = parseDate('January 15, 2024', 'MMMM dd, yyyy', new Date(), 'en');
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
    });

    it('should parse with Turkish locale', () => {
      const result = parseDate('15 Ocak 2024', 'dd MMMM yyyy', new Date(), 'tr');
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
    });
  });

  describe('parseISODate', () => {
    it('should parse ISO 8601 string', () => {
      const result = parseISODate('2024-01-15T12:30:45.000Z');
      expect(result.toISOString()).toBe('2024-01-15T12:30:45.000Z');
    });

    it('should parse ISO date only', () => {
      const result = parseISODate('2024-01-15');
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
    });

    it('should parse ISO with timezone offset', () => {
      const result = parseISODate('2024-01-15T15:30:00+03:00');
      expect(result.getTime()).toBe(new Date('2024-01-15T12:30:00Z').getTime());
    });
  });

  describe('createDate', () => {
    it('should create date with year, month, day', () => {
      const result = createDate(2024, 0, 15);
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
    });

    it('should create date with time components', () => {
      const result = createDate(2024, 5, 20, 14, 30, 45);
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(5);
      expect(result.getDate()).toBe(20);
      expect(result.getHours()).toBe(14);
      expect(result.getMinutes()).toBe(30);
      expect(result.getSeconds()).toBe(45);
    });

    it('should create date with milliseconds', () => {
      const result = createDate(2024, 0, 15, 12, 30, 45, 500);
      expect(result.getMilliseconds()).toBe(500);
    });

    it('should default time to midnight', () => {
      const result = createDate(2024, 0, 15);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });
  });

  describe('today', () => {
    it('should return today at midnight', () => {
      const result = today();
      const now = new Date();
      expect(result.getFullYear()).toBe(now.getFullYear());
      expect(result.getMonth()).toBe(now.getMonth());
      expect(result.getDate()).toBe(now.getDate());
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });
  });

  describe('now', () => {
    it('should return current date and time', () => {
      const before = Date.now();
      const result = now();
      const after = Date.now();
      expect(result.getTime()).toBeGreaterThanOrEqual(before);
      expect(result.getTime()).toBeLessThanOrEqual(after);
    });
  });

  describe('Getter Functions', () => {
    describe('year', () => {
      it('should get year from date', () => {
        expect(year(FIXED_DATE)).toBe(2024);
      });

      it('should work with ISO string', () => {
        expect(year('2024-01-15T12:00:00Z')).toBe(2024);
      });

      it('should work with timestamp', () => {
        expect(year(FIXED_DATE.getTime())).toBe(2024);
      });
    });

    describe('month', () => {
      it('should get month from date (0-indexed)', () => {
        expect(month(FIXED_DATE)).toBe(0); // January
      });

      it('should return 11 for December', () => {
        expect(month(new Date('2024-12-15'))).toBe(11);
      });
    });

    describe('dayOfMonth', () => {
      it('should get day of month', () => {
        expect(dayOfMonth(FIXED_DATE)).toBe(15);
      });

      it('should return 1 for first day', () => {
        expect(dayOfMonth(new Date('2024-01-01'))).toBe(1);
      });

      it('should return 31 for last day of January', () => {
        expect(dayOfMonth(new Date('2024-01-31'))).toBe(31);
      });
    });

    describe('dayOfWeek', () => {
      it('should get day of week (0=Sunday)', () => {
        // 2024-01-15 is Monday
        expect(dayOfWeek(FIXED_DATE)).toBe(1);
      });

      it('should return 0 for Sunday', () => {
        expect(dayOfWeek(new Date('2024-01-14'))).toBe(0);
      });

      it('should return 6 for Saturday', () => {
        expect(dayOfWeek(new Date('2024-01-13'))).toBe(6);
      });
    });

    describe('hours', () => {
      it('should get hours from date', () => {
        // hours() returns local time, so we just verify it returns a valid hour
        const result = hours(FIXED_DATE);
        expect(result).toBeGreaterThanOrEqual(0);
        expect(result).toBeLessThanOrEqual(23);
      });
    });

    describe('minutes', () => {
      it('should get minutes from date', () => {
        expect(minutes(FIXED_DATE)).toBe(30);
      });
    });

    describe('seconds', () => {
      it('should get seconds from date', () => {
        expect(seconds(FIXED_DATE)).toBe(45);
      });
    });

    describe('milliseconds', () => {
      it('should get milliseconds from date', () => {
        expect(milliseconds(FIXED_DATE)).toBe(500);
      });
    });

    describe('weekOfYear', () => {
      it('should get week number', () => {
        const result = weekOfYear(FIXED_DATE);
        expect(result).toBeGreaterThanOrEqual(1);
        expect(result).toBeLessThanOrEqual(53);
      });

      it('should return 1 for first week of year', () => {
        // First week of 2024 (depends on locale)
        const jan1 = new Date('2024-01-01');
        const result = weekOfYear(jan1, 'en');
        expect(result).toBe(1);
      });

      it('should work with Turkish locale', () => {
        const result = weekOfYear(FIXED_DATE, 'tr');
        expect(typeof result).toBe('number');
      });
    });

    describe('quarter', () => {
      it('should return 1 for Q1', () => {
        expect(quarter(FIXED_DATE)).toBe(1); // January
        expect(quarter(new Date('2024-03-15'))).toBe(1); // March
      });

      it('should return 2 for Q2', () => {
        expect(quarter(new Date('2024-04-15'))).toBe(2);
        expect(quarter(new Date('2024-06-15'))).toBe(2);
      });

      it('should return 3 for Q3', () => {
        expect(quarter(new Date('2024-07-15'))).toBe(3);
        expect(quarter(new Date('2024-09-15'))).toBe(3);
      });

      it('should return 4 for Q4', () => {
        expect(quarter(new Date('2024-10-15'))).toBe(4);
        expect(quarter(new Date('2024-12-15'))).toBe(4);
      });
    });

    describe('getDaysInMonth', () => {
      it('should return 31 for January', () => {
        expect(getDaysInMonth(FIXED_DATE)).toBe(31);
      });

      it('should return 29 for February in leap year', () => {
        expect(getDaysInMonth(new Date('2024-02-15'))).toBe(29);
      });

      it('should return 28 for February in non-leap year', () => {
        expect(getDaysInMonth(new Date('2023-02-15'))).toBe(28);
      });

      it('should return 30 for April', () => {
        expect(getDaysInMonth(new Date('2024-04-15'))).toBe(30);
      });
    });

    describe('getDaysInYearFn', () => {
      it('should return 366 for leap year', () => {
        expect(getDaysInYearFn(FIXED_DATE)).toBe(366); // 2024 is leap year
      });

      it('should return 365 for non-leap year', () => {
        expect(getDaysInYearFn(new Date('2023-01-15'))).toBe(365);
      });
    });

    describe('getWeeksInMonthFn', () => {
      it('should return weeks in month', () => {
        const result = getWeeksInMonthFn(FIXED_DATE);
        expect(result).toBeGreaterThanOrEqual(4);
        expect(result).toBeLessThanOrEqual(6);
      });

      it('should work with Turkish locale', () => {
        const result = getWeeksInMonthFn(FIXED_DATE, 'tr');
        expect(result).toBeGreaterThanOrEqual(4);
      });

      it('should work with English locale', () => {
        const result = getWeeksInMonthFn(FIXED_DATE, 'en');
        expect(result).toBeGreaterThanOrEqual(4);
      });
    });
  });

  describe('getAge', () => {
    it('should calculate age correctly', () => {
      // Person born on Jan 15, 1990
      const birthDate = new Date('1990-01-15');
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth();
      const currentDay = new Date().getDate();

      // Calculate expected age
      let expectedAge = currentYear - 1990;
      if (currentMonth < 0 || (currentMonth === 0 && currentDay < 15)) {
        expectedAge--;
      }

      const result = getAge(birthDate);
      expect(result).toBe(expectedAge);
    });

    it('should work with ISO string', () => {
      const result = getAge('2000-06-15');
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth();
      const currentDay = new Date().getDate();

      let expectedAge = currentYear - 2000;
      if (currentMonth < 5 || (currentMonth === 5 && currentDay < 15)) {
        expectedAge--;
      }

      expect(result).toBe(expectedAge);
    });

    it('should return 0 for newborn', () => {
      const recentDate = new Date();
      recentDate.setMonth(recentDate.getMonth() - 1); // 1 month ago
      const result = getAge(recentDate);
      expect(result).toBe(0);
    });

    it('should handle birth date in the future (negative age)', () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 5);
      const result = getAge(futureDate);
      expect(result).toBe(-5);
    });
  });
});
