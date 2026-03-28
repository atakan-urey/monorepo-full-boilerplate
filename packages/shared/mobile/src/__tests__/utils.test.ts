/**
 * Mobile Utils Unit Tests
 */

import {
  wp,
  hp,
  scale,
  verticalScale,
  moderateScale,
  isIOS,
  isAndroid,
  isTablet,
  truncateText,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  debounce,
  isValidEmail,
  isValidTurkishPhone,
  generateId,
  SCREEN_DIMENSIONS,
} from '../lib/utils';

describe('Responsive Scaling', () => {
  it('wp should return width percentage', () => {
    const result = wp(50);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  it('hp should return height percentage', () => {
    const result = hp(50);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  it('scale should scale based on screen width', () => {
    const result = scale(100);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  it('verticalScale should scale based on screen height', () => {
    const result = verticalScale(100);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  it('moderateScale should apply moderate scaling with custom factor', () => {
    const result = moderateScale(100, 0.5);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  it('moderateScale should use default factor when not specified', () => {
    const result = moderateScale(100);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  it('SCREEN_DIMENSIONS should have width and height', () => {
    expect(SCREEN_DIMENSIONS.width).toBe(375);
    expect(SCREEN_DIMENSIONS.height).toBe(812);
  });
});

describe('Platform Detection', () => {
  it('isIOS should be a boolean', () => {
    expect(typeof isIOS).toBe('boolean');
  });

  it('isAndroid should be a boolean', () => {
    expect(typeof isAndroid).toBe('boolean');
  });

  it('isTablet should return a boolean', () => {
    expect(typeof isTablet()).toBe('boolean');
  });
});

describe('truncateText', () => {
  it('should not truncate short text', () => {
    expect(truncateText('Hello', 10)).toBe('Hello');
  });

  it('should truncate long text with ellipsis', () => {
    // truncateText(str, length) returns str.slice(0, length - suffix.length) + suffix
    // So truncate('Hello World', 8) = 'Hello' (5 chars) + '...' (3 chars) = 8 chars total
    expect(truncateText('Hello World', 8)).toBe('Hello...');
    expect(truncateText('Hello World', 10)).toBe('Hello W...');
  });

  it('should handle exact length', () => {
    expect(truncateText('Hello', 5)).toBe('Hello');
  });
});

describe('formatCurrency', () => {
  it('should format TRY by default', () => {
    const result = formatCurrency(1234.56);
    expect(result).toContain('1.234,56');
  });

  it('should format USD', () => {
    const result = formatCurrency(1234.56, 'USD', 'en-US');
    expect(result).toContain('1,234.56');
  });

  it('should handle zero', () => {
    const result = formatCurrency(0);
    expect(result).toContain('0');
  });
});

describe('formatDate', () => {
  it('should format Date object', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date);
    expect(result).toContain('2024');
    expect(result).toContain('15');
  });

  it('should format date string', () => {
    const result = formatDate('2024-01-15');
    expect(result).toContain('2024');
  });

  it('should accept custom options', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date, { year: '2-digit' });
    expect(result).toContain('24');
  });
});

describe('formatRelativeTime', () => {
  it('should format seconds ago', () => {
    const date = new Date(Date.now() - 30 * 1000);
    const result = formatRelativeTime(date);
    expect(result).toMatch(/saniye|second/i);
  });

  it('should format minutes ago', () => {
    const date = new Date(Date.now() - 5 * 60 * 1000);
    const result = formatRelativeTime(date);
    expect(result).toMatch(/dakika|minute/i);
  });

  it('should format hours ago', () => {
    const date = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const result = formatRelativeTime(date);
    expect(result).toMatch(/saat|hour/i);
  });

  it('should format days ago', () => {
    const date = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const result = formatRelativeTime(date);
    expect(result).toMatch(/gün|day/i);
  });

  it('should accept string date', () => {
    const dateStr = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const result = formatRelativeTime(dateStr);
    expect(result).toMatch(/saat|hour/i);
  });
});

describe('debounce', () => {
  jest.useFakeTimers();

  it('should debounce function calls', () => {
    const fn = jest.fn();
    const debouncedFn = debounce(fn, 100);

    debouncedFn('a');
    debouncedFn('b');
    debouncedFn('c');

    expect(fn).not.toHaveBeenCalled();

    jest.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('c');
  });

  it('should reset timer on subsequent calls', () => {
    const fn = jest.fn();
    const debouncedFn = debounce(fn, 100);

    debouncedFn('a');
    jest.advanceTimersByTime(50);
    debouncedFn('b');
    jest.advanceTimersByTime(50);
    debouncedFn('c');
    jest.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('c');
  });

  afterAll(() => {
    jest.useRealTimers();
  });
});

describe('isValidEmail', () => {
  it('should validate correct email', () => {
    expect(isValidEmail('test@example.com')).toBe(true);
    expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
  });

  it('should invalidate incorrect email', () => {
    expect(isValidEmail('invalid')).toBe(false);
    expect(isValidEmail('invalid@')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
    expect(isValidEmail('test@.com')).toBe(false);
  });
});

describe('isValidTurkishPhone', () => {
  it('should validate correct phone numbers', () => {
    expect(isValidTurkishPhone('5321234567')).toBe(true);
    expect(isValidTurkishPhone('05321234567')).toBe(true);
    expect(isValidTurkishPhone('+905321234567')).toBe(true);
    expect(isValidTurkishPhone('532 123 45 67')).toBe(true);
  });

  it('should invalidate incorrect phone numbers', () => {
    expect(isValidTurkishPhone('1234567890')).toBe(false);
    expect(isValidTurkishPhone('532123')).toBe(false);
    expect(isValidTurkishPhone('abc')).toBe(false);
  });
});

describe('generateId', () => {
  it('should generate a string', () => {
    const id = generateId();
    expect(typeof id).toBe('string');
  });

  it('should generate unique ids', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      ids.add(generateId());
    }
    expect(ids.size).toBe(100);
  });

  it('should have reasonable length', () => {
    const id = generateId();
    expect(id.length).toBeGreaterThan(5);
    expect(id.length).toBeLessThan(20);
  });
});
