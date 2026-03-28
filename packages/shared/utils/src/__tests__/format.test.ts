/**
 * Date Format Functions - Unit Tests
 *
 * Tests for format.ts covering all formatting functions with various
 * input types, locales, and edge cases.
 */

import {
  format,
  formatRelative,
  formatDistanceBetween,
  formatFromNow,
  formatDurationString,
  formatIntervalDuration,
  formatRange,
} from '../date/format';

// Fixed dates for predictable test results (using UTC)
const FIXED_DATE = new Date('2024-01-15T12:30:45.000Z');
const FIXED_DATE_2 = new Date('2024-02-20T15:45:30.000Z');
const FIXED_DATE_3 = new Date('2025-03-25T08:15:00.000Z');

describe('Date Format Functions', () => {
  describe('format', () => {
    describe('with predefined format keys', () => {
      // Note: short format is dd/MM/yyyy (day first, not month)
      it('should format date with "short" format', () => {
        const result = format(FIXED_DATE, 'short', 'en');
        // Format is dd/MM/yyyy
        expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
        // Day 15 is at the start
        expect(result).toMatch(/^15\//);
      });

      it('should format date with "medium" format', () => {
        const result = format(FIXED_DATE, 'medium', 'en');
        expect(result).toBe('15 Jan 2024');
      });

      it('should format date with "long" format', () => {
        const result = format(FIXED_DATE, 'long', 'en');
        expect(result).toBe('15 January 2024');
      });

      it('should format date with "full" format', () => {
        const result = format(FIXED_DATE, 'full', 'en');
        expect(result).toBe('Monday, 15 January 2024');
      });

      it('should format date with "time" format', () => {
        const result = format(FIXED_DATE, 'time', 'en');
        // Time depends on local timezone, just check format
        expect(result).toMatch(/^\d{2}:\d{2}$/);
      });

      it('should format date with "timeWithSeconds" format', () => {
        const result = format(FIXED_DATE, 'timeWithSeconds', 'en');
        expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
      });

      it('should format date with "time12h" format', () => {
        const result = format(FIXED_DATE, 'time12h', 'en');
        expect(result).toMatch(/^\d{2}:\d{2} (AM|PM)$/);
      });

      it('should format date with "dateTime" format', () => {
        const result = format(FIXED_DATE, 'dateTime', 'en');
        expect(result).toMatch(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/);
      });

      it('should format date with "dateTimeWithSeconds" format', () => {
        const result = format(FIXED_DATE, 'dateTimeWithSeconds', 'en');
        expect(result).toMatch(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}/);
      });

      it('should format date with "dateTimeLong" format', () => {
        const result = format(FIXED_DATE, 'dateTimeLong', 'en');
        expect(result).toMatch(/15 January 2024 \d{2}:\d{2}/);
      });

      it('should format date with "dateTimeFull" format', () => {
        const result = format(FIXED_DATE, 'dateTimeFull', 'en');
        expect(result).toMatch(/Monday, 15 January 2024 \d{2}:\d{2}/);
      });

      it('should format date with "iso" format', () => {
        const result = format(FIXED_DATE, 'iso', 'en');
        expect(result).toBe('2024-01-15');
      });

      it('should format date with "isoDateTime" format', () => {
        const result = format(FIXED_DATE, 'isoDateTime', 'en');
        expect(result).toMatch(/^2024-01-15T\d{2}:\d{2}:\d{2}$/);
      });

      it('should format date with "monthYear" format', () => {
        const result = format(FIXED_DATE, 'monthYear', 'en');
        expect(result).toBe('January 2024');
      });

      it('should format date with "monthDay" format', () => {
        const result = format(FIXED_DATE, 'monthDay', 'en');
        expect(result).toBe('15 January');
      });

      it('should format date with "weekday" format', () => {
        const result = format(FIXED_DATE, 'weekday', 'en');
        expect(result).toBe('Monday');
      });

      it('should format date with "weekdayShort" format', () => {
        const result = format(FIXED_DATE, 'weekdayShort', 'en');
        expect(result).toBe('Mon');
      });

      it('should format date with "apiDate" format', () => {
        const result = format(FIXED_DATE, 'apiDate', 'en');
        expect(result).toBe('2024-01-15');
      });

      it('should format date with "apiDateTime" format', () => {
        const result = format(FIXED_DATE, 'apiDateTime', 'en');
        expect(result).toMatch(/^2024-01-15 \d{2}:\d{2}:\d{2}$/);
      });
    });

    describe('with custom format patterns', () => {
      it('should format date with custom pattern dd.MM.yyyy', () => {
        const result = format(FIXED_DATE, 'dd.MM.yyyy', 'en');
        expect(result).toBe('15.01.2024');
      });

      it('should format date with custom pattern yyyy/MM/dd', () => {
        const result = format(FIXED_DATE, 'yyyy/MM/dd', 'en');
        expect(result).toBe('2024/01/15');
      });

      it('should format date with custom pattern HH:mm:ss.SSS', () => {
        const result = format(FIXED_DATE, 'HH:mm:ss.SSS', 'en');
        expect(result).toMatch(/^\d{2}:\d{2}:\d{2}\.\d{3}$/);
      });
    });

    describe('with different input types', () => {
      it('should format from Date object', () => {
        const result = format(new Date('2024-06-15T10:00:00Z'), 'iso', 'en');
        expect(result).toBe('2024-06-15');
      });

      it('should format from ISO string', () => {
        const result = format('2024-06-15T10:00:00Z', 'iso', 'en');
        expect(result).toBe('2024-06-15');
      });

      it('should format from timestamp', () => {
        const timestamp = new Date('2024-06-15T10:00:00Z').getTime();
        const result = format(timestamp, 'iso', 'en');
        expect(result).toBe('2024-06-15');
      });
    });

    describe('with different locales', () => {
      it('should format date with Turkish locale by default', () => {
        const result = format(FIXED_DATE, 'long');
        expect(result).toBe('15 Ocak 2024');
      });

      it('should format date with English locale', () => {
        const result = format(FIXED_DATE, 'long', 'en');
        expect(result).toBe('15 January 2024');
      });

      it('should format weekday with Turkish locale', () => {
        const result = format(FIXED_DATE, 'weekday', 'tr');
        expect(result).toBe('Pazartesi');
      });

      it('should format month with Turkish locale', () => {
        const result = format(FIXED_DATE, 'monthYear', 'tr');
        expect(result).toBe('Ocak 2024');
      });
    });

    describe('with default parameters', () => {
      it('should use medium format by default', () => {
        const result = format(FIXED_DATE);
        // Default is Turkish locale with medium format
        expect(result).toBe('15 Oca 2024');
      });
    });
  });

  describe('formatRelative', () => {
    describe('relative date formatting', () => {
      it('should format date relative to base date', () => {
        const baseDate = new Date('2024-01-16T12:00:00Z');
        const result = formatRelative(FIXED_DATE, baseDate, 'en');
        expect(result).toMatch(/yesterday/i);
      });

      it('should format same day date', () => {
        const sameDay = new Date('2024-01-15T08:00:00Z');
        const result = formatRelative(sameDay, FIXED_DATE, 'en');
        expect(result).toMatch(/today/i);
      });

      it('should format date with Turkish locale', () => {
        const baseDate = new Date('2024-01-16T12:00:00Z');
        const result = formatRelative(FIXED_DATE, baseDate, 'tr');
        expect(result).toMatch(/dün/i);
      });
    });

    describe('with different input types', () => {
      it('should accept ISO string for date', () => {
        const result = formatRelative('2024-01-14T12:00:00Z', FIXED_DATE, 'en');
        expect(typeof result).toBe('string');
      });

      it('should accept timestamp for date', () => {
        const timestamp = new Date('2024-01-14T12:00:00Z').getTime();
        const result = formatRelative(timestamp, FIXED_DATE, 'en');
        expect(typeof result).toBe('string');
      });

      it('should accept ISO string for base date', () => {
        const result = formatRelative(FIXED_DATE, '2024-01-16T12:00:00Z', 'en');
        expect(result).toMatch(/yesterday/i);
      });
    });

    describe('with default parameters', () => {
      it('should use current date as default base date', () => {
        const result = formatRelative(new Date());
        expect(result).toMatch(/bugün/i);
      });
    });
  });

  describe('formatDistanceBetween', () => {
    describe('distance formatting', () => {
      it('should format distance between two dates', () => {
        const result = formatDistanceBetween(FIXED_DATE, FIXED_DATE_2, {
          locale: 'en',
        });
        expect(result).toMatch(/month|days/i);
      });

      it('should format distance with suffix', () => {
        const result = formatDistanceBetween(FIXED_DATE, FIXED_DATE_2, {
          addSuffix: true,
          locale: 'en',
        });
        expect(result).toMatch(/ago|in/i);
      });

      it('should include seconds when specified', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T12:00:30Z');
        const result = formatDistanceBetween(date1, date2, {
          includeSeconds: true,
          locale: 'en',
        });
        expect(result).toMatch(/second|minute/i);
      });
    });

    describe('with different locales', () => {
      it('should format with Turkish locale', () => {
        const result = formatDistanceBetween(FIXED_DATE, FIXED_DATE_2, {
          locale: 'tr',
        });
        expect(typeof result).toBe('string');
      });

      it('should format with Turkish locale and suffix', () => {
        const result = formatDistanceBetween(FIXED_DATE, FIXED_DATE_2, {
          addSuffix: true,
          locale: 'tr',
        });
        expect(result).toMatch(/önce|içinde/i);
      });
    });

    describe('with default parameters', () => {
      it('should use current date as default base date', () => {
        const pastDate = new Date(Date.now() - 1000 * 60 * 60 * 24); // 1 day ago
        const result = formatDistanceBetween(pastDate);
        expect(typeof result).toBe('string');
      });

      it('should use default options when not specified', () => {
        const result = formatDistanceBetween(FIXED_DATE, FIXED_DATE_2);
        expect(typeof result).toBe('string');
      });
    });
  });

  describe('formatFromNow', () => {
    describe('distance from now', () => {
      it('should format past date from now with suffix', () => {
        const pastDate = new Date(Date.now() - 1000 * 60 * 60); // 1 hour ago
        const result = formatFromNow(pastDate, { locale: 'en' });
        expect(result).toMatch(/hour.*ago/i);
      });

      it('should format future date from now with suffix', () => {
        const futureDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 3); // 3 days from now
        const result = formatFromNow(futureDate, { locale: 'en' });
        expect(result).toMatch(/in.*days/i);
      });

      it('should format without suffix when specified', () => {
        const pastDate = new Date(Date.now() - 1000 * 60 * 60); // 1 hour ago
        const result = formatFromNow(pastDate, { addSuffix: false, locale: 'en' });
        expect(result).not.toMatch(/ago/i);
      });
    });

    describe('with Turkish locale', () => {
      it('should format past date in Turkish', () => {
        const pastDate = new Date(Date.now() - 1000 * 60 * 60 * 2); // 2 hours ago
        const result = formatFromNow(pastDate, { locale: 'tr' });
        expect(result).toMatch(/önce/i);
      });

      it('should format future date in Turkish', () => {
        const futureDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 5); // 5 days from now
        const result = formatFromNow(futureDate, { locale: 'tr' });
        // Turkish uses "sonra" (after/later) for future dates
        expect(result).toMatch(/sonra|içinde/i);
      });
    });

    describe('with different input types', () => {
      it('should accept ISO string', () => {
        const isoString = new Date(Date.now() - 1000 * 60 * 30).toISOString();
        const result = formatFromNow(isoString, { locale: 'en' });
        expect(result).toMatch(/minute|hour/i);
      });

      it('should accept timestamp', () => {
        const timestamp = Date.now() - 1000 * 60 * 60 * 5;
        const result = formatFromNow(timestamp, { locale: 'en' });
        expect(result).toMatch(/hour/i);
      });
    });
  });

  describe('formatDurationString', () => {
    describe('duration formatting', () => {
      it('should format hours and minutes', () => {
        const result = formatDurationString({ hours: 2, minutes: 30 }, { locale: 'en' });
        expect(result).toMatch(/2 hours 30 minutes/i);
      });

      it('should format days, hours, and minutes', () => {
        const result = formatDurationString({ days: 1, hours: 5, minutes: 45 }, { locale: 'en' });
        expect(result).toMatch(/1 day 5 hours 45 minutes/i);
      });

      it('should format years and months', () => {
        const result = formatDurationString({ years: 2, months: 6 }, { locale: 'en' });
        expect(result).toMatch(/2 years 6 months/i);
      });

      it('should format single units', () => {
        const result = formatDurationString({ hours: 1 }, { locale: 'en' });
        expect(result).toMatch(/1 hour/i);
      });
    });

    describe('with format options', () => {
      it('should format with specific units only', () => {
        const result = formatDurationString(
          { days: 1, hours: 5, minutes: 30, seconds: 15 },
          { format: ['days', 'hours'], locale: 'en' },
        );
        expect(result).toMatch(/day/i);
        expect(result).toMatch(/hour/i);
        expect(result).not.toMatch(/minute/i);
      });

      it('should show zero values when zero option is true', () => {
        const result = formatDurationString(
          { hours: 2, minutes: 0 },
          { zero: true, format: ['hours', 'minutes'], locale: 'en' },
        );
        expect(result).toMatch(/0 minutes/i);
      });

      it('should use custom delimiter', () => {
        const result = formatDurationString(
          { hours: 2, minutes: 30 },
          { delimiter: ', ', locale: 'en' },
        );
        expect(result).toMatch(/2 hours, 30 minutes/i);
      });
    });

    describe('with Turkish locale', () => {
      it('should format duration in Turkish', () => {
        const result = formatDurationString({ hours: 2, minutes: 30 }, { locale: 'tr' });
        expect(result).toMatch(/saat|dakika/i);
      });
    });

    describe('with empty duration', () => {
      it('should handle empty duration object', () => {
        const result = formatDurationString({}, { locale: 'en' });
        expect(result).toBe('');
      });
    });
  });

  describe('formatIntervalDuration', () => {
    describe('interval formatting', () => {
      it('should format interval between two dates', () => {
        const result = formatIntervalDuration(FIXED_DATE, FIXED_DATE_2, {
          locale: 'en',
        });
        expect(result).toMatch(/month|day/i);
      });

      it('should format year-long interval', () => {
        const result = formatIntervalDuration(FIXED_DATE, FIXED_DATE_3, {
          locale: 'en',
        });
        expect(result).toMatch(/year|month|day/i);
      });

      it('should format short interval', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T14:30:00Z');
        const result = formatIntervalDuration(date1, date2, { locale: 'en' });
        expect(result).toMatch(/hour|minute/i);
      });
    });

    describe('with format options', () => {
      it('should format with specific units', () => {
        const result = formatIntervalDuration(FIXED_DATE, FIXED_DATE_2, {
          format: ['months', 'days'],
          locale: 'en',
        });
        expect(typeof result).toBe('string');
      });

      it('should use custom delimiter', () => {
        const date1 = new Date('2024-01-15T12:00:00Z');
        const date2 = new Date('2024-01-15T14:30:00Z');
        const result = formatIntervalDuration(date1, date2, {
          delimiter: ' | ',
          locale: 'en',
        });
        expect(result).toMatch(/\|/);
      });
    });

    describe('with different input types', () => {
      it('should accept ISO strings', () => {
        const result = formatIntervalDuration('2024-01-15T12:00:00Z', '2024-01-20T12:00:00Z', {
          locale: 'en',
        });
        expect(result).toMatch(/day/i);
      });

      it('should accept timestamps', () => {
        const timestamp1 = new Date('2024-01-15T12:00:00Z').getTime();
        const timestamp2 = new Date('2024-01-20T12:00:00Z').getTime();
        const result = formatIntervalDuration(timestamp1, timestamp2, {
          locale: 'en',
        });
        expect(result).toMatch(/day/i);
      });
    });

    describe('with Turkish locale', () => {
      it('should format interval in Turkish', () => {
        const result = formatIntervalDuration(FIXED_DATE, FIXED_DATE_2, {
          locale: 'tr',
        });
        expect(typeof result).toBe('string');
      });
    });
  });

  describe('formatRange', () => {
    describe('range formatting', () => {
      it('should format date range with short format', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2, 'short', 'en');
        // Format is dd/MM/yyyy, not MM/dd/yyyy
        expect(result).toBe('15/01/2024 - 20/02/2024');
      });

      it('should format date range with medium format', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2, 'medium', 'en');
        expect(result).toBe('15 Jan 2024 - 20 Feb 2024');
      });

      it('should format date range with long format', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2, 'long', 'en');
        expect(result).toBe('15 January 2024 - 20 February 2024');
      });

      it('should format date range with iso format', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2, 'iso', 'en');
        expect(result).toBe('2024-01-15 - 2024-02-20');
      });
    });

    describe('with custom format', () => {
      it('should format range with custom pattern', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2, 'dd.MM.yyyy', 'en');
        expect(result).toBe('15.01.2024 - 20.02.2024');
      });
    });

    describe('with different locales', () => {
      it('should format range in Turkish', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2, 'long', 'tr');
        // Turkish uses special character for February
        expect(result).toMatch(/15 Ocak 2024 - 20 .ubat 2024/);
      });
    });

    describe('with different input types', () => {
      it('should accept ISO strings', () => {
        const result = formatRange('2024-01-15T12:00:00Z', '2024-02-20T12:00:00Z', 'short', 'en');
        // Format is dd/MM/yyyy
        expect(result).toBe('15/01/2024 - 20/02/2024');
      });

      it('should accept timestamps', () => {
        const timestamp1 = new Date('2024-01-15T12:00:00Z').getTime();
        const timestamp2 = new Date('2024-02-20T12:00:00Z').getTime();
        const result = formatRange(timestamp1, timestamp2, 'short', 'en');
        expect(result).toBe('15/01/2024 - 20/02/2024');
      });
    });

    describe('with default parameters', () => {
      it('should use medium format and Turkish locale by default', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE_2);
        // Turkish abbreviations
        expect(result).toMatch(/15 Oca 2024 - 20 .ub 2024/);
      });
    });

    describe('edge cases', () => {
      it('should handle same date range', () => {
        const result = formatRange(FIXED_DATE, FIXED_DATE, 'short', 'en');
        expect(result).toBe('15/01/2024 - 15/01/2024');
      });

      it('should handle reversed date range (end before start)', () => {
        const result = formatRange(FIXED_DATE_2, FIXED_DATE, 'short', 'en');
        expect(result).toBe('20/02/2024 - 15/01/2024');
      });
    });
  });
});
