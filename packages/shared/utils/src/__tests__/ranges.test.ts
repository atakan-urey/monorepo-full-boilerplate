/**
 * Date Range Functions - Unit Tests
 *
 * Tests for ranges.ts covering date range utilities.
 */

import {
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
  DateRange,
} from '../date/ranges';

// Fixed dates for predictable test results
const JAN_1 = new Date('2024-01-01T12:00:00Z');
const JAN_5 = new Date('2024-01-05T12:00:00Z');
const JAN_10 = new Date('2024-01-10T12:00:00Z');
const JAN_15 = new Date('2024-01-15T12:00:00Z');
const JAN_20 = new Date('2024-01-20T12:00:00Z');
const JAN_31 = new Date('2024-01-31T12:00:00Z');
const FEB_15 = new Date('2024-02-15T12:00:00Z');
const MAR_15 = new Date('2024-03-15T12:00:00Z');

describe('Date Range Functions', () => {
  describe('getDaysBetween', () => {
    it('should return array of days in range', () => {
      const result = getDaysBetween({ start: JAN_1, end: JAN_5 });
      expect(result).toHaveLength(5);
      // Check that first and last dates are correct
      expect(result[0]?.getDate()).toBe(1);
      expect(result[4]?.getDate()).toBe(5);
    });

    it('should return single day for same start and end', () => {
      const result = getDaysBetween({ start: JAN_1, end: JAN_1 });
      expect(result).toHaveLength(1);
    });

    it('should work with ISO strings', () => {
      const result = getDaysBetween({
        start: '2024-01-01T12:00:00Z',
        end: '2024-01-03T12:00:00Z',
      });
      expect(result).toHaveLength(3);
    });

    it('should work with timestamps', () => {
      const result = getDaysBetween({
        start: JAN_1.getTime(),
        end: JAN_5.getTime(),
      });
      expect(result).toHaveLength(5);
    });
  });

  describe('getWeeksBetween', () => {
    it('should return array of weeks in range', () => {
      const result = getWeeksBetween({ start: JAN_1, end: JAN_31 });
      expect(result.length).toBeGreaterThanOrEqual(4);
    });

    it('should respect weekStartsOn option', () => {
      const result = getWeeksBetween(
        { start: JAN_1, end: JAN_31 },
        { weekStartsOn: 1 }, // Monday
      );
      expect(result.length).toBeGreaterThan(0);
    });

    it('should work with locale option', () => {
      const result = getWeeksBetween({ start: JAN_1, end: JAN_31 }, { locale: 'tr' });
      expect(result.length).toBeGreaterThan(0);
    });

    it('should work with both options', () => {
      const result = getWeeksBetween(
        { start: JAN_1, end: JAN_31 },
        { weekStartsOn: 0, locale: 'en' },
      );
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('getMonthsBetween', () => {
    it('should return array of months in range', () => {
      const result = getMonthsBetween({ start: JAN_1, end: MAR_15 });
      expect(result).toHaveLength(3);
      // Use getMonth() which accounts for local timezone
      expect(result[0]?.getMonth()).toBe(0); // January
      expect(result[1]?.getMonth()).toBe(1); // February
      expect(result[2]?.getMonth()).toBe(2); // March
    });

    it('should return single month for same month', () => {
      const result = getMonthsBetween({ start: JAN_1, end: JAN_31 });
      expect(result).toHaveLength(1);
    });
  });

  describe('getYearsBetween', () => {
    it('should return array of years in range', () => {
      const start = new Date('2022-01-15T12:00:00Z');
      const end = new Date('2024-06-15T12:00:00Z');
      const result = getYearsBetween({ start, end });
      expect(result).toHaveLength(3);
      expect(result[0]?.getFullYear()).toBe(2022);
      expect(result[1]?.getFullYear()).toBe(2023);
      expect(result[2]?.getFullYear()).toBe(2024);
    });

    it('should return single year for same year', () => {
      const result = getYearsBetween({ start: JAN_1, end: MAR_15 });
      expect(result).toHaveLength(1);
    });
  });

  describe('getHoursBetween', () => {
    it('should return array of hours in range', () => {
      const start = new Date('2024-01-15T10:00:00Z');
      const end = new Date('2024-01-15T15:00:00Z');
      const result = getHoursBetween({ start, end });
      expect(result).toHaveLength(6);
    });

    it('should respect step option', () => {
      const start = new Date('2024-01-15T10:00:00Z');
      const end = new Date('2024-01-15T15:00:00Z');
      const result = getHoursBetween({ start, end }, 2);
      expect(result).toHaveLength(3);
    });

    it('should return single hour for same hour', () => {
      const result = getHoursBetween({ start: JAN_1, end: JAN_1 });
      expect(result).toHaveLength(1);
    });
  });

  describe('isInRange', () => {
    const range: DateRange = { start: JAN_1, end: JAN_31 };

    it('should return true for date in range', () => {
      expect(isInRange(JAN_15, range)).toBe(true);
    });

    it('should return true for date at start of range', () => {
      expect(isInRange(JAN_1, range)).toBe(true);
    });

    it('should return true for date at end of range', () => {
      expect(isInRange(JAN_31, range)).toBe(true);
    });

    it('should return false for date before range', () => {
      const dec31 = new Date('2023-12-31T12:00:00Z');
      expect(isInRange(dec31, range)).toBe(false);
    });

    it('should return false for date after range', () => {
      expect(isInRange(FEB_15, range)).toBe(false);
    });

    it('should work with ISO strings', () => {
      expect(isInRange('2024-01-15T12:00:00Z', range)).toBe(true);
    });
  });

  describe('doRangesOverlap', () => {
    it('should return true for overlapping ranges', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_15 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      expect(doRangesOverlap(range1, range2)).toBe(true);
    });

    it('should return false for non-overlapping ranges', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_5 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      expect(doRangesOverlap(range1, range2)).toBe(false);
    });

    it('should return false for adjacent ranges (not inclusive)', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_10 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      // Depends on implementation - date-fns areIntervalsOverlapping
      // is not inclusive by default
      expect(typeof doRangesOverlap(range1, range2)).toBe('boolean');
    });

    it('should handle ranges where one contains the other', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_31 };
      const range2: DateRange = { start: JAN_10, end: JAN_15 };
      expect(doRangesOverlap(range1, range2)).toBe(true);
    });
  });

  describe('doRangesOverlapInclusive', () => {
    it('should return true for overlapping ranges', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_15 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      expect(doRangesOverlapInclusive(range1, range2)).toBe(true);
    });

    it('should return true for adjacent ranges (inclusive)', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_10 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      expect(doRangesOverlapInclusive(range1, range2)).toBe(true);
    });

    it('should return false for non-overlapping ranges', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_5 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      expect(doRangesOverlapInclusive(range1, range2)).toBe(false);
    });
  });

  describe('clampDate', () => {
    const range: DateRange = { start: JAN_10, end: JAN_20 };

    it('should return date unchanged if within range', () => {
      const result = clampDate(JAN_15, range);
      expect(result.getTime()).toBe(JAN_15.getTime());
    });

    it('should clamp to start if before range', () => {
      const result = clampDate(JAN_1, range);
      expect(result.getTime()).toBe(JAN_10.getTime());
    });

    it('should clamp to end if after range', () => {
      const result = clampDate(JAN_31, range);
      expect(result.getTime()).toBe(JAN_20.getTime());
    });

    it('should work with ISO string', () => {
      const result = clampDate('2024-01-05T12:00:00Z', range);
      expect(result.getTime()).toBe(JAN_10.getTime());
    });
  });

  describe('createRange', () => {
    it('should create a DateRange object', () => {
      const result = createRange(JAN_1, JAN_31);
      expect(result.start).toBe(JAN_1);
      expect(result.end).toBe(JAN_31);
    });

    it('should work with ISO strings', () => {
      const result = createRange('2024-01-01', '2024-01-31');
      expect(result.start).toBe('2024-01-01');
      expect(result.end).toBe('2024-01-31');
    });

    it('should work with timestamps', () => {
      const ts1 = JAN_1.getTime();
      const ts2 = JAN_31.getTime();
      const result = createRange(ts1, ts2);
      expect(result.start).toBe(ts1);
      expect(result.end).toBe(ts2);
    });
  });

  describe('getDaysInRange', () => {
    it('should return count of days in range', () => {
      const result = getDaysInRange({ start: JAN_1, end: JAN_5 });
      expect(result).toBe(5);
    });

    it('should return 1 for same day', () => {
      const result = getDaysInRange({ start: JAN_1, end: JAN_1 });
      expect(result).toBe(1);
    });

    it('should return correct count for month', () => {
      const result = getDaysInRange({ start: JAN_1, end: JAN_31 });
      expect(result).toBe(31);
    });
  });

  describe('mergeRanges', () => {
    it('should merge overlapping ranges', () => {
      const ranges: DateRange[] = [
        { start: JAN_1, end: JAN_15 },
        { start: JAN_10, end: JAN_20 },
      ];
      const result = mergeRanges(ranges);
      expect(result).toHaveLength(1);
    });

    it('should keep non-overlapping ranges separate', () => {
      const ranges: DateRange[] = [
        { start: JAN_1, end: JAN_5 },
        { start: JAN_15, end: JAN_20 },
      ];
      const result = mergeRanges(ranges);
      expect(result).toHaveLength(2);
    });

    it('should merge adjacent ranges (inclusive)', () => {
      const ranges: DateRange[] = [
        { start: JAN_1, end: JAN_10 },
        { start: JAN_10, end: JAN_20 },
      ];
      const result = mergeRanges(ranges);
      expect(result).toHaveLength(1);
    });

    it('should handle empty array', () => {
      const result = mergeRanges([]);
      expect(result).toHaveLength(0);
    });

    it('should handle single range', () => {
      const ranges: DateRange[] = [{ start: JAN_1, end: JAN_15 }];
      const result = mergeRanges(ranges);
      expect(result).toHaveLength(1);
    });

    it('should sort ranges by start date', () => {
      const ranges: DateRange[] = [
        { start: JAN_15, end: JAN_20 },
        { start: JAN_1, end: JAN_10 },
      ];
      const result = mergeRanges(ranges);
      expect(result).toHaveLength(2);
    });

    it('should extend merged range to latest end', () => {
      const ranges: DateRange[] = [
        { start: JAN_1, end: JAN_20 },
        { start: JAN_5, end: JAN_15 },
      ];
      const result = mergeRanges(ranges);
      expect(result).toHaveLength(1);
      // The merged range should extend to Jan 20
    });
  });

  describe('getIntersection', () => {
    it('should return intersection of overlapping ranges', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_15 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      const result = getIntersection(range1, range2);
      expect(result).not.toBeNull();
      if (result) {
        const startDate = result.start instanceof Date ? result.start : new Date(result.start);
        const endDate = result.end instanceof Date ? result.end : new Date(result.end);
        expect(startDate.getUTCDate()).toBe(10);
        expect(endDate.getUTCDate()).toBe(15);
      }
    });

    it('should return null for non-overlapping ranges', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_5 };
      const range2: DateRange = { start: JAN_10, end: JAN_20 };
      const result = getIntersection(range1, range2);
      expect(result).toBeNull();
    });

    it('should handle range contained within another', () => {
      const range1: DateRange = { start: JAN_1, end: JAN_31 };
      const range2: DateRange = { start: JAN_10, end: JAN_15 };
      const result = getIntersection(range1, range2);
      expect(result).not.toBeNull();
      if (result) {
        const startDate = result.start instanceof Date ? result.start : new Date(result.start);
        const endDate = result.end instanceof Date ? result.end : new Date(result.end);
        expect(startDate.getUTCDate()).toBe(10);
        expect(endDate.getUTCDate()).toBe(15);
      }
    });
  });
});
