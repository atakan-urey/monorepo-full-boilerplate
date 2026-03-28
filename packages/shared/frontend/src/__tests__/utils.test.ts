/**
 * Utils Unit Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cn } from '../utils/cn';
import {
  formatCurrency,
  formatNumber,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  formatBytes,
  formatPhoneNumber,
  truncate,
  capitalize,
  titleCase,
  slugify,
} from '../utils/format';
import { storage, sessionStorage as sessionStorageUtil, cookies } from '../utils/storage';

describe('cn (className merge)', () => {
  it('should merge class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('should handle conditional classes', () => {
    const condition = false;
    expect(cn('foo', condition && 'bar', 'baz')).toBe('foo baz');
  });

  it('should merge tailwind classes correctly', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });

  it('should handle arrays', () => {
    expect(cn(['foo', 'bar'])).toBe('foo bar');
  });

  it('should handle objects', () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz');
  });

  it('should handle undefined and null', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar');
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

describe('formatNumber', () => {
  it('should format with thousand separators', () => {
    const result = formatNumber(1234567);
    expect(result).toBe('1.234.567');
  });

  it('should respect locale', () => {
    const result = formatNumber(1234567, 'en-US');
    expect(result).toBe('1,234,567');
  });
});

describe('formatDate', () => {
  it('should format date with default options', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date);
    expect(result).toContain('2024');
    expect(result).toContain('15');
  });

  it('should accept string date', () => {
    const result = formatDate('2024-01-15');
    expect(result).toContain('2024');
  });

  it('should accept timestamp', () => {
    const result = formatDate(1705276800000); // 2024-01-15
    expect(result).toContain('2024');
  });
});

describe('formatDateTime', () => {
  it('should format date and time', () => {
    const date = new Date('2024-01-15T14:30:00');
    const result = formatDateTime(date);
    expect(result).toContain('2024');
    expect(result).toContain('14');
    expect(result).toContain('30');
  });
});

describe('formatRelativeTime', () => {
  it('should format seconds ago', () => {
    const date = new Date(Date.now() - 30 * 1000); // 30 seconds ago
    const result = formatRelativeTime(date);
    expect(result).toMatch(/saniye|second/i);
  });

  it('should format minutes ago', () => {
    const date = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
    const result = formatRelativeTime(date);
    expect(result).toMatch(/dakika|minute/i);
  });

  it('should format hours ago', () => {
    const date = new Date(Date.now() - 3 * 60 * 60 * 1000); // 3 hours ago
    const result = formatRelativeTime(date);
    expect(result).toMatch(/saat|hour/i);
  });

  it('should format days ago', () => {
    const date = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // 5 days ago
    const result = formatRelativeTime(date);
    expect(result).toMatch(/gün|day/i);
  });

  it('should format as date when over 30 days', () => {
    const date = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000); // 60 days ago
    const result = formatRelativeTime(date);
    // Should contain year or month since it falls back to formatDate
    expect(result.length).toBeGreaterThan(5);
  });
});

describe('formatBytes', () => {
  it('should format 0 bytes', () => {
    expect(formatBytes(0)).toBe('0 Bytes');
  });

  it('should format bytes', () => {
    expect(formatBytes(500)).toBe('500 Bytes');
  });

  it('should format KB', () => {
    expect(formatBytes(1024)).toBe('1 KB');
  });

  it('should format MB', () => {
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
  });

  it('should format GB', () => {
    expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB');
  });

  it('should respect decimals', () => {
    expect(formatBytes(1536, 1)).toBe('1.5 KB');
  });
});

describe('formatPhoneNumber', () => {
  it('should format Turkish phone number', () => {
    expect(formatPhoneNumber('5321234567')).toBe('+90 (532) 123 45 67');
  });

  it('should handle already formatted input', () => {
    expect(formatPhoneNumber('532-123-45-67')).toBe('+90 (532) 123 45 67');
  });

  it("should return original if format doesn't match", () => {
    expect(formatPhoneNumber('123')).toBe('123');
  });

  it('should use custom country code', () => {
    expect(formatPhoneNumber('5321234567', '+1')).toBe('+1 (532) 123 45 67');
  });
});

describe('truncate', () => {
  it('should not truncate short text', () => {
    expect(truncate('Hello', 10)).toBe('Hello');
  });

  it('should truncate long text', () => {
    expect(truncate('Hello World', 8)).toBe('Hello...');
  });

  it('should use custom ellipsis', () => {
    expect(truncate('Hello World', 8, '…')).toBe('Hello W…');
  });
});

describe('capitalize', () => {
  it('should capitalize first letter', () => {
    expect(capitalize('hello')).toBe('Hello');
  });

  it('should lowercase rest', () => {
    expect(capitalize('hELLO')).toBe('Hello');
  });

  it('should handle single char', () => {
    expect(capitalize('h')).toBe('H');
  });
});

describe('titleCase', () => {
  it('should convert to title case', () => {
    expect(titleCase('hello world')).toBe('Hello World');
  });

  it('should handle uppercase input', () => {
    expect(titleCase('HELLO WORLD')).toBe('Hello World');
  });
});

describe('slugify', () => {
  it('should convert to slug', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });

  it('should remove special characters', () => {
    expect(slugify('Hello, World!')).toBe('hello-world');
  });

  it('should handle multiple spaces', () => {
    expect(slugify('Hello   World')).toBe('hello-world');
  });

  it('should trim leading/trailing dashes', () => {
    expect(slugify(' Hello World ')).toBe('hello-world');
  });

  it('should handle Turkish characters', () => {
    expect(slugify('Merhaba Dünya')).toBe('merhaba-dnya');
  });
});

describe('storage (localStorage wrapper)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const localStorageMock = window.localStorage as any;

  beforeEach(() => {
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    localStorageMock.removeItem.mockClear();
    localStorageMock.clear.mockClear();
  });

  describe('get', () => {
    it('should return fallback when item not found', () => {
      localStorageMock.getItem.mockReturnValue(null);
      expect(storage.get('key', 'fallback')).toBe('fallback');
    });

    it('should return parsed value', () => {
      localStorageMock.getItem.mockReturnValue(JSON.stringify({ foo: 'bar' }));
      expect(storage.get('key', {})).toEqual({ foo: 'bar' });
    });

    it('should return fallback on parse error', () => {
      localStorageMock.getItem.mockReturnValue('invalid json');
      expect(storage.get('key', 'fallback')).toBe('fallback');
    });
  });

  describe('set', () => {
    it('should set stringified value', () => {
      storage.set('key', { foo: 'bar' });
      expect(localStorageMock.setItem).toHaveBeenCalledWith('key', JSON.stringify({ foo: 'bar' }));
    });
  });

  describe('remove', () => {
    it('should remove item', () => {
      storage.remove('key');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('key');
    });
  });

  describe('clear', () => {
    it('should clear storage', () => {
      storage.clear();
      expect(localStorageMock.clear).toHaveBeenCalled();
    });
  });
});

describe('sessionStorage wrapper', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sessionStorageMock = window.sessionStorage as any;

  beforeEach(() => {
    sessionStorageMock.getItem.mockClear();
    sessionStorageMock.setItem.mockClear();
    sessionStorageMock.removeItem.mockClear();
    sessionStorageMock.clear.mockClear();
  });

  it('should get value from sessionStorage', () => {
    sessionStorageMock.getItem.mockReturnValue(JSON.stringify('value'));
    expect(sessionStorageUtil.get('key', 'default')).toBe('value');
  });

  it('should return fallback when sessionStorage is empty', () => {
    sessionStorageMock.getItem.mockReturnValue(null);
    expect(sessionStorageUtil.get('key', 'default')).toBe('default');
  });

  it('should set value in sessionStorage', () => {
    sessionStorageUtil.set('key', 'value');
    expect(sessionStorageMock.setItem).toHaveBeenCalledWith('key', JSON.stringify('value'));
  });

  it('should remove value from sessionStorage', () => {
    sessionStorageUtil.remove('key');
    expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('key');
  });

  it('should clear sessionStorage', () => {
    sessionStorageUtil.clear();
    expect(sessionStorageMock.clear).toHaveBeenCalled();
  });
});

describe('cookies', () => {
  const originalCookie = document.cookie;

  beforeEach(() => {
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: '',
    });
  });

  afterEach(() => {
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: originalCookie,
    });
  });

  describe('get', () => {
    it('should return null for non-existent cookie', () => {
      expect(cookies.get('nonexistent')).toBeNull();
    });

    it('should return cookie value', () => {
      document.cookie = 'testCookie=testValue';
      expect(cookies.get('testCookie')).toBe('testValue');
    });
  });

  describe('set', () => {
    it('should set cookie', () => {
      cookies.set('test', 'value', 7);
      expect(document.cookie).toContain('test=value');
    });
  });

  describe('remove', () => {
    it('should remove cookie by setting expired date', () => {
      cookies.remove('test');
      expect(document.cookie).toContain('test=');
      expect(document.cookie).toContain('expires=Thu, 01 Jan 1970');
    });
  });
});
