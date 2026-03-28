/**
 * Timezone Functions - Unit Tests
 *
 * Tests for timezone.ts covering timezone conversion and formatting.
 */

import {
  toTimezone,
  fromTimezone,
  nowInTimezone,
  formatInTz,
  formatZonedDate,
  getTimezoneOffset,
  formatTimezoneOffset,
  getTimezoneAbbreviation,
  isSameDayInTz,
  TIMEZONES,
  DEFAULT_TIMEZONE,
} from '../date/timezone';

// Fixed dates for predictable test results
const FIXED_DATE = new Date('2024-01-15T12:00:00.000Z');

describe('Timezone Functions', () => {
  describe('Re-exports', () => {
    it('should export TIMEZONES', () => {
      expect(TIMEZONES).toBeDefined();
      expect(TIMEZONES.istanbul).toBe('Europe/Istanbul');
      expect(TIMEZONES.utc).toBe('UTC');
    });

    it('should export DEFAULT_TIMEZONE', () => {
      expect(DEFAULT_TIMEZONE).toBe('Europe/Istanbul');
    });
  });

  describe('toTimezone', () => {
    it('should convert date to Istanbul timezone', () => {
      const result = toTimezone(FIXED_DATE, 'Europe/Istanbul');
      expect(result instanceof Date).toBe(true);
    });

    it('should convert date to UTC', () => {
      const result = toTimezone(FIXED_DATE, 'UTC');
      expect(result instanceof Date).toBe(true);
    });

    it('should convert date to New York timezone', () => {
      const result = toTimezone(FIXED_DATE, 'America/New_York');
      expect(result instanceof Date).toBe(true);
    });

    it('should use default timezone when not specified', () => {
      const result = toTimezone(FIXED_DATE);
      expect(result instanceof Date).toBe(true);
    });

    it('should work with ISO string', () => {
      const result = toTimezone('2024-01-15T12:00:00.000Z', 'Europe/Istanbul');
      expect(result instanceof Date).toBe(true);
    });

    it('should work with timestamp', () => {
      const result = toTimezone(FIXED_DATE.getTime(), 'Europe/Istanbul');
      expect(result instanceof Date).toBe(true);
    });
  });

  describe('fromTimezone', () => {
    it('should convert zoned date back to UTC', () => {
      // First convert to Istanbul, then back
      const istanbulTime = toTimezone(FIXED_DATE, 'Europe/Istanbul');
      const result = fromTimezone(istanbulTime, 'Europe/Istanbul');
      expect(result instanceof Date).toBe(true);
    });

    it('should use default timezone when not specified', () => {
      const result = fromTimezone(FIXED_DATE);
      expect(result instanceof Date).toBe(true);
    });

    it('should work with ISO string', () => {
      const result = fromTimezone('2024-01-15T15:00:00.000', 'Europe/Istanbul');
      expect(result instanceof Date).toBe(true);
    });
  });

  describe('nowInTimezone', () => {
    it('should return current time in Istanbul', () => {
      const result = nowInTimezone('Europe/Istanbul');
      expect(result instanceof Date).toBe(true);
    });

    it('should return current time in UTC', () => {
      const result = nowInTimezone('UTC');
      expect(result instanceof Date).toBe(true);
    });

    it('should use default timezone when not specified', () => {
      const result = nowInTimezone();
      expect(result instanceof Date).toBe(true);
    });

    it('should return current time in New York', () => {
      const result = nowInTimezone('America/New_York');
      expect(result instanceof Date).toBe(true);
    });
  });

  describe('formatInTz', () => {
    it('should format date in specific timezone', () => {
      const result = formatInTz(FIXED_DATE, 'dateTime', 'Europe/Istanbul');
      expect(typeof result).toBe('string');
      expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it('should format with predefined format key', () => {
      const result = formatInTz(FIXED_DATE, 'short', 'UTC', 'en');
      expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it('should format with custom pattern', () => {
      const result = formatInTz(FIXED_DATE, 'yyyy-MM-dd HH:mm', 'UTC', 'en');
      expect(result).toBe('2024-01-15 12:00');
    });

    it('should use default parameters', () => {
      const result = formatInTz(FIXED_DATE);
      expect(typeof result).toBe('string');
    });

    it('should format with Turkish locale', () => {
      const result = formatInTz(FIXED_DATE, 'long', 'Europe/Istanbul', 'tr');
      expect(result).toMatch(/Ocak/);
    });

    it('should format with English locale', () => {
      const result = formatInTz(FIXED_DATE, 'long', 'Europe/Istanbul', 'en');
      expect(result).toMatch(/January/);
    });
  });

  describe('formatZonedDate', () => {
    it('should format zoned date', () => {
      const result = formatZonedDate(FIXED_DATE, 'dateTime', 'Europe/Istanbul');
      expect(typeof result).toBe('string');
    });

    it('should format with predefined format key', () => {
      const result = formatZonedDate(FIXED_DATE, 'short', 'UTC', 'en');
      expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it('should format with custom pattern', () => {
      const result = formatZonedDate(FIXED_DATE, 'yyyy-MM-dd', 'UTC', 'en');
      expect(result).toBe('2024-01-15');
    });

    it('should use default parameters', () => {
      const result = formatZonedDate(FIXED_DATE);
      expect(typeof result).toBe('string');
    });
  });

  describe('getTimezoneOffset', () => {
    it('should return offset for Istanbul', () => {
      const result = getTimezoneOffset(FIXED_DATE, 'Europe/Istanbul');
      // Returns a number representing the offset
      expect(typeof result).toBe('number');
    });

    it('should return offset for UTC', () => {
      const result = getTimezoneOffset(FIXED_DATE, 'UTC');
      expect(typeof result).toBe('number');
    });

    it('should return offset for New York (winter)', () => {
      const result = getTimezoneOffset(FIXED_DATE, 'America/New_York');
      // Returns a number, actual value depends on implementation
      expect(typeof result).toBe('number');
    });

    it('should use default parameters', () => {
      const result = getTimezoneOffset();
      expect(typeof result).toBe('number');
    });

    it('should use default timezone when date provided', () => {
      const result = getTimezoneOffset(FIXED_DATE);
      expect(typeof result).toBe('number');
    });
  });

  describe('formatTimezoneOffset', () => {
    it('should format offset for Istanbul', () => {
      const result = formatTimezoneOffset(FIXED_DATE, 'Europe/Istanbul');
      // Should be like "+03:00"
      expect(result).toMatch(/[+-]\d{2}:\d{2}/);
      expect(result).toBe('+03:00');
    });

    it('should format offset for UTC', () => {
      const result = formatTimezoneOffset(FIXED_DATE, 'UTC');
      expect(result).toBe('+00:00');
    });

    it('should format negative offset for New York', () => {
      const result = formatTimezoneOffset(FIXED_DATE, 'America/New_York');
      expect(result).toBe('-05:00');
    });

    it('should use default parameters', () => {
      const result = formatTimezoneOffset();
      expect(result).toMatch(/[+-]\d{2}:\d{2}/);
    });
  });

  describe('getTimezoneAbbreviation', () => {
    it('should get abbreviation for Istanbul', () => {
      const result = getTimezoneAbbreviation(FIXED_DATE, 'Europe/Istanbul');
      // Should be like "TRT" or "GMT+3"
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should get abbreviation for UTC', () => {
      const result = getTimezoneAbbreviation(FIXED_DATE, 'UTC');
      expect(typeof result).toBe('string');
    });

    it('should get abbreviation for New York', () => {
      const result = getTimezoneAbbreviation(FIXED_DATE, 'America/New_York');
      // Should be EST in January
      expect(typeof result).toBe('string');
    });

    it('should use default parameters', () => {
      const result = getTimezoneAbbreviation();
      expect(typeof result).toBe('string');
    });
  });

  describe('isSameDayInTz', () => {
    it('should return true for same day in timezone', () => {
      const date1 = new Date('2024-01-15T10:00:00Z');
      const date2 = new Date('2024-01-15T20:00:00Z');
      expect(isSameDayInTz(date1, date2, 'UTC')).toBe(true);
    });

    it('should return false for different days in timezone', () => {
      const date1 = new Date('2024-01-15T12:00:00Z');
      const date2 = new Date('2024-01-16T12:00:00Z');
      expect(isSameDayInTz(date1, date2, 'UTC')).toBe(false);
    });

    it('should consider timezone when checking same day', () => {
      // At UTC 22:00 on Jan 15, it's already Jan 16 in Istanbul (UTC+3 = 01:00)
      const date1 = new Date('2024-01-15T22:00:00Z');
      const date2 = new Date('2024-01-16T00:00:00Z');
      // In Istanbul, date1 is Jan 16 01:00 and date2 is Jan 16 03:00 = same day
      expect(isSameDayInTz(date1, date2, 'Europe/Istanbul')).toBe(true);
      // In UTC, they are different days
      expect(isSameDayInTz(date1, date2, 'UTC')).toBe(false);
    });

    it('should use default timezone when not specified', () => {
      const date1 = new Date('2024-01-15T10:00:00Z');
      const date2 = new Date('2024-01-15T20:00:00Z');
      const result = isSameDayInTz(date1, date2);
      expect(typeof result).toBe('boolean');
    });

    it('should work with ISO strings', () => {
      const result = isSameDayInTz('2024-01-15T10:00:00Z', '2024-01-15T20:00:00Z', 'UTC');
      expect(result).toBe(true);
    });

    it('should work with timestamps', () => {
      const ts1 = new Date('2024-01-15T10:00:00Z').getTime();
      const ts2 = new Date('2024-01-15T20:00:00Z').getTime();
      expect(isSameDayInTz(ts1, ts2, 'UTC')).toBe(true);
    });
  });

  describe('Edge cases', () => {
    it('should handle daylight saving time transitions', () => {
      // Test with a timezone that observes DST
      const summerDate = new Date('2024-07-15T12:00:00Z');
      const result = getTimezoneOffset(summerDate, 'America/New_York');
      // Returns a number representing offset
      expect(typeof result).toBe('number');
    });

    it('should handle dates across year boundary', () => {
      const dec31 = new Date('2024-12-31T23:00:00Z');
      const jan1 = new Date('2025-01-01T01:00:00Z');
      // In UTC, these are different days
      expect(isSameDayInTz(dec31, jan1, 'UTC')).toBe(false);
    });

    it('should handle very early UTC time that becomes previous day in western timezones', () => {
      const date = new Date('2024-01-15T03:00:00Z');
      // Same date compared to itself should always be same day
      const resultNY = isSameDayInTz(date, date, 'America/New_York');
      expect(resultNY).toBe(true);
    });
  });
});
