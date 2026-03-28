/**
 * Date Constants - Unit Tests
 *
 * Tests for constants.ts covering DATE_FORMATS, LOCALES, TIMEZONES, and helper functions.
 */

import {
  DATE_FORMATS,
  LOCALES,
  DEFAULT_LOCALE,
  getLocale,
  TIMEZONES,
  DEFAULT_TIMEZONE,
} from '../date/constants';
import type { DateFormatKey, LocaleKey, TimezoneKey } from '../date/constants';

describe('Date Constants', () => {
  describe('DATE_FORMATS', () => {
    describe('Date only formats', () => {
      it('should have short format', () => {
        expect(DATE_FORMATS.short).toBe('dd/MM/yyyy');
      });

      it('should have medium format', () => {
        expect(DATE_FORMATS.medium).toBe('dd MMM yyyy');
      });

      it('should have long format', () => {
        expect(DATE_FORMATS.long).toBe('dd MMMM yyyy');
      });

      it('should have full format', () => {
        expect(DATE_FORMATS.full).toBe('EEEE, dd MMMM yyyy');
      });
    });

    describe('Time only formats', () => {
      it('should have time format', () => {
        expect(DATE_FORMATS.time).toBe('HH:mm');
      });

      it('should have timeWithSeconds format', () => {
        expect(DATE_FORMATS.timeWithSeconds).toBe('HH:mm:ss');
      });

      it('should have time12h format', () => {
        expect(DATE_FORMATS.time12h).toBe('hh:mm a');
      });
    });

    describe('Date and time formats', () => {
      it('should have dateTime format', () => {
        expect(DATE_FORMATS.dateTime).toBe('dd/MM/yyyy HH:mm');
      });

      it('should have dateTimeWithSeconds format', () => {
        expect(DATE_FORMATS.dateTimeWithSeconds).toBe('dd/MM/yyyy HH:mm:ss');
      });

      it('should have dateTimeLong format', () => {
        expect(DATE_FORMATS.dateTimeLong).toBe('dd MMMM yyyy HH:mm');
      });

      it('should have dateTimeFull format', () => {
        expect(DATE_FORMATS.dateTimeFull).toBe('EEEE, dd MMMM yyyy HH:mm');
      });
    });

    describe('ISO formats', () => {
      it('should have iso format', () => {
        expect(DATE_FORMATS.iso).toBe('yyyy-MM-dd');
      });

      it('should have isoDateTime format', () => {
        expect(DATE_FORMATS.isoDateTime).toBe("yyyy-MM-dd'T'HH:mm:ss");
      });

      it('should have isoDateTimeTz format', () => {
        expect(DATE_FORMATS.isoDateTimeTz).toBe("yyyy-MM-dd'T'HH:mm:ssxxx");
      });
    });

    describe('Relative/Display formats', () => {
      it('should have monthYear format', () => {
        expect(DATE_FORMATS.monthYear).toBe('MMMM yyyy');
      });

      it('should have monthDay format', () => {
        expect(DATE_FORMATS.monthDay).toBe('dd MMMM');
      });

      it('should have weekday format', () => {
        expect(DATE_FORMATS.weekday).toBe('EEEE');
      });

      it('should have weekdayShort format', () => {
        expect(DATE_FORMATS.weekdayShort).toBe('EEE');
      });
    });

    describe('API formats', () => {
      it('should have apiDate format', () => {
        expect(DATE_FORMATS.apiDate).toBe('yyyy-MM-dd');
      });

      it('should have apiDateTime format', () => {
        expect(DATE_FORMATS.apiDateTime).toBe('yyyy-MM-dd HH:mm:ss');
      });
    });

    describe('Format completeness', () => {
      it('should have all expected format keys', () => {
        const expectedKeys: DateFormatKey[] = [
          'short',
          'medium',
          'long',
          'full',
          'time',
          'timeWithSeconds',
          'time12h',
          'dateTime',
          'dateTimeWithSeconds',
          'dateTimeLong',
          'dateTimeFull',
          'iso',
          'isoDateTime',
          'isoDateTimeTz',
          'monthYear',
          'monthDay',
          'weekday',
          'weekdayShort',
          'apiDate',
          'apiDateTime',
        ];

        expectedKeys.forEach((key) => {
          expect(DATE_FORMATS[key]).toBeDefined();
        });
      });

      it('all format values should be strings', () => {
        Object.values(DATE_FORMATS).forEach((format) => {
          expect(typeof format).toBe('string');
          expect(format.length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe('LOCALES', () => {
    it('should have Turkish locale', () => {
      expect(LOCALES.tr).toBeDefined();
      expect(LOCALES.tr.code).toBe('tr');
    });

    it('should have English locale', () => {
      expect(LOCALES.en).toBeDefined();
      expect(LOCALES.en.code).toBe('en-US');
    });

    it('should have exactly 2 locales', () => {
      const localeKeys = Object.keys(LOCALES);
      expect(localeKeys).toHaveLength(2);
      expect(localeKeys).toContain('tr');
      expect(localeKeys).toContain('en');
    });
  });

  describe('DEFAULT_LOCALE', () => {
    it('should be Turkish', () => {
      expect(DEFAULT_LOCALE).toBe('tr');
    });

    it('should be a valid LocaleKey', () => {
      const validKeys: LocaleKey[] = ['tr', 'en'];
      expect(validKeys).toContain(DEFAULT_LOCALE);
    });
  });

  describe('getLocale', () => {
    it('should return Turkish locale for "tr"', () => {
      const locale = getLocale('tr');
      expect(locale.code).toBe('tr');
    });

    it('should return English locale for "en"', () => {
      const locale = getLocale('en');
      expect(locale.code).toBe('en-US');
    });

    it('should return default locale (Turkish) when no argument', () => {
      const locale = getLocale();
      expect(locale.code).toBe('tr');
    });

    it('returned locale should have localize property', () => {
      const locale = getLocale('tr');
      expect(locale.localize).toBeDefined();
    });

    it('returned locale should have formatLong property', () => {
      const locale = getLocale('tr');
      expect(locale.formatLong).toBeDefined();
    });
  });

  describe('TIMEZONES', () => {
    it('should have Istanbul timezone', () => {
      expect(TIMEZONES.istanbul).toBe('Europe/Istanbul');
    });

    it('should have UTC timezone', () => {
      expect(TIMEZONES.utc).toBe('UTC');
    });

    it('should have London timezone', () => {
      expect(TIMEZONES.london).toBe('Europe/London');
    });

    it('should have New York timezone', () => {
      expect(TIMEZONES.newYork).toBe('America/New_York');
    });

    it('should have Los Angeles timezone', () => {
      expect(TIMEZONES.losAngeles).toBe('America/Los_Angeles');
    });

    it('should have Tokyo timezone', () => {
      expect(TIMEZONES.tokyo).toBe('Asia/Tokyo');
    });

    it('should have Berlin timezone', () => {
      expect(TIMEZONES.berlin).toBe('Europe/Berlin');
    });

    it('should have exactly 7 timezones', () => {
      const timezoneKeys = Object.keys(TIMEZONES);
      expect(timezoneKeys).toHaveLength(7);
    });

    it('all timezone values should be valid IANA timezone strings', () => {
      const validPatterns = [
        /^[A-Z][a-z]+\/[A-Z][a-z_]+$/,
        /^[A-Z][a-z]+\/[A-Z][a-z]+_[A-Z][a-z]+$/,
        /^UTC$/,
      ];

      Object.values(TIMEZONES).forEach((tz) => {
        const isValid = validPatterns.some((pattern) => pattern.test(tz));
        expect(isValid).toBe(true);
      });
    });
  });

  describe('DEFAULT_TIMEZONE', () => {
    it('should be Istanbul', () => {
      expect(DEFAULT_TIMEZONE).toBe('Europe/Istanbul');
    });

    it('should match TIMEZONES.istanbul', () => {
      expect(DEFAULT_TIMEZONE).toBe(TIMEZONES.istanbul);
    });
  });

  describe('Type Safety', () => {
    it('DateFormatKey type should work correctly', () => {
      // This is a compile-time check, but we can verify at runtime
      const formatKey: DateFormatKey = 'short';
      expect(DATE_FORMATS[formatKey]).toBeDefined();
    });

    it('LocaleKey type should work correctly', () => {
      const localeKey: LocaleKey = 'tr';
      expect(LOCALES[localeKey]).toBeDefined();
    });

    it('TimezoneKey type should work correctly', () => {
      const tzKey: TimezoneKey = 'istanbul';
      expect(TIMEZONES[tzKey]).toBeDefined();
    });
  });
});
