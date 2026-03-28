import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  cn,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  debounce,
  throttle,
  sleep,
  generateId,
  truncate,
  capitalize,
  isEmpty,
  deepClone,
  pick,
  omit,
  groupBy,
  uniqueBy,
} from '../lib/utils';

describe('cn (className merge)', () => {
  it('should merge class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('should handle conditional classes', () => {
    const condition = false;
    expect(cn('foo', condition && 'bar', 'baz')).toBe('foo baz');
  });

  it('should merge tailwind classes correctly', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });
});

describe('formatCurrency', () => {
  it('should format TRY by default', () => {
    const result = formatCurrency(1234.56);
    expect(result).toContain('1.234');
  });

  it('should format USD', () => {
    const result = formatCurrency(1234.56, 'USD', 'en-US');
    expect(result).toContain('$');
    expect(result).toContain('1,234.56');
  });

  it('should handle zero', () => {
    const result = formatCurrency(0);
    expect(result).toContain('0');
  });

  it('should handle negative numbers', () => {
    const result = formatCurrency(-100, 'USD', 'en-US');
    expect(result).toContain('-');
    expect(result).toContain('100');
  });
});

describe('formatDate', () => {
  it('should format Date object', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date);
    expect(result).toContain('2024');
    expect(result).toContain('15');
  });

  it('should format string date', () => {
    const result = formatDate('2024-06-20');
    expect(result).toContain('2024');
  });

  it('should format timestamp', () => {
    const timestamp = new Date('2024-03-10').getTime();
    const result = formatDate(timestamp);
    expect(result).toContain('2024');
  });

  it('should accept custom options', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date, { weekday: 'long' }, 'en-US');
    expect(result).toContain('Monday');
  });
});

describe('formatRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should format seconds ago', () => {
    const date = new Date('2024-06-15T11:59:30Z');
    const result = formatRelativeTime(date, 'en-US');
    expect(result).toContain('30');
    expect(result.toLowerCase()).toContain('second');
  });

  it('should format minutes ago', () => {
    const date = new Date('2024-06-15T11:55:00Z');
    const result = formatRelativeTime(date, 'en-US');
    expect(result).toContain('5');
    expect(result.toLowerCase()).toContain('minute');
  });

  it('should format hours ago', () => {
    const date = new Date('2024-06-15T09:00:00Z');
    const result = formatRelativeTime(date, 'en-US');
    expect(result).toContain('3');
    expect(result.toLowerCase()).toContain('hour');
  });

  it('should format days ago', () => {
    const date = new Date('2024-06-12T12:00:00Z');
    const result = formatRelativeTime(date, 'en-US');
    expect(result).toContain('3');
    expect(result.toLowerCase()).toContain('day');
  });

  it('should format months ago', () => {
    const date = new Date('2024-04-15T12:00:00Z');
    const result = formatRelativeTime(date, 'en-US');
    expect(result).toContain('2');
    expect(result.toLowerCase()).toContain('month');
  });

  it('should format years ago', () => {
    const date = new Date('2022-06-15T12:00:00Z');
    const result = formatRelativeTime(date, 'en-US');
    expect(result).toContain('2');
    expect(result.toLowerCase()).toContain('year');
  });
});

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should debounce function calls', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced();
    debounced();
    debounced();

    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should pass arguments to debounced function', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced('arg1', 'arg2');
    vi.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledWith('arg1', 'arg2');
  });

  it('should reset timer on subsequent calls', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced();
    vi.advanceTimersByTime(50);
    debounced();
    vi.advanceTimersByTime(50);
    debounced();
    vi.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('throttle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should execute immediately on first call', () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should throttle subsequent calls', () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled();
    throttled();
    throttled();

    expect(fn).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);
    throttled();

    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should pass arguments', () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled('arg1');

    expect(fn).toHaveBeenCalledWith('arg1');
  });
});

describe('sleep', () => {
  it('should resolve after specified time', async () => {
    vi.useFakeTimers();

    const promise = sleep(100);
    vi.advanceTimersByTime(100);

    await expect(promise).resolves.toBeUndefined();

    vi.useRealTimers();
  });
});

describe('generateId', () => {
  it('should generate id with default length', () => {
    const id = generateId();
    expect(id).toHaveLength(12);
  });

  it('should generate id with custom length', () => {
    const id = generateId(20);
    expect(id).toHaveLength(20);
  });

  it('should generate unique ids', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    expect(ids.size).toBe(100);
  });

  it('should only contain alphanumeric characters', () => {
    const id = generateId(100);
    expect(id).toMatch(/^[A-Za-z0-9]+$/);
  });
});

describe('truncate', () => {
  it('should not truncate short text', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('should truncate long text', () => {
    expect(truncate('hello world', 8)).toBe('hello...');
  });

  it('should use custom suffix', () => {
    expect(truncate('hello world', 8, '…')).toBe('hello w…');
  });

  it('should handle exact length', () => {
    expect(truncate('hello', 5)).toBe('hello');
  });
});

describe('capitalize', () => {
  it('should capitalize first letter', () => {
    expect(capitalize('hello')).toBe('Hello');
  });

  it('should handle empty string', () => {
    expect(capitalize('')).toBe('');
  });

  it('should handle single character', () => {
    expect(capitalize('a')).toBe('A');
  });

  it('should not change already capitalized', () => {
    expect(capitalize('Hello')).toBe('Hello');
  });
});

describe('isEmpty', () => {
  it('should return true for null', () => {
    expect(isEmpty(null)).toBe(true);
  });

  it('should return true for undefined', () => {
    expect(isEmpty(undefined)).toBe(true);
  });

  it('should return true for empty string', () => {
    expect(isEmpty('')).toBe(true);
    expect(isEmpty('   ')).toBe(true);
  });

  it('should return true for empty array', () => {
    expect(isEmpty([])).toBe(true);
  });

  it('should return true for empty object', () => {
    expect(isEmpty({})).toBe(true);
  });

  it('should return false for non-empty string', () => {
    expect(isEmpty('hello')).toBe(false);
  });

  it('should return false for non-empty array', () => {
    expect(isEmpty([1, 2, 3])).toBe(false);
  });

  it('should return false for non-empty object', () => {
    expect(isEmpty({ a: 1 })).toBe(false);
  });

  it('should return false for numbers', () => {
    expect(isEmpty(0)).toBe(false);
    expect(isEmpty(42)).toBe(false);
  });

  it('should return false for booleans', () => {
    expect(isEmpty(false)).toBe(false);
    expect(isEmpty(true)).toBe(false);
  });
});

describe('deepClone', () => {
  it('should clone primitive values', () => {
    expect(deepClone(42)).toBe(42);
    expect(deepClone('hello')).toBe('hello');
  });

  it('should clone arrays', () => {
    const arr = [1, 2, 3];
    const cloned = deepClone(arr);
    expect(cloned).toEqual(arr);
    expect(cloned).not.toBe(arr);
  });

  it('should clone nested objects', () => {
    const obj = { a: { b: { c: 1 } } };
    const cloned = deepClone(obj);
    expect(cloned).toEqual(obj);
    expect(cloned.a).not.toBe(obj.a);
    expect(cloned.a.b).not.toBe(obj.a.b);
  });

  it('should clone arrays inside objects', () => {
    const obj = { items: [1, 2, 3] };
    const cloned = deepClone(obj);
    expect(cloned.items).toEqual(obj.items);
    expect(cloned.items).not.toBe(obj.items);
  });
});

describe('pick', () => {
  it('should pick specified keys', () => {
    const obj = { a: 1, b: 2, c: 3 };
    expect(pick(obj, ['a', 'c'])).toEqual({ a: 1, c: 3 });
  });

  it('should handle missing keys', () => {
    const obj = { a: 1, b: 2 };
    expect(pick(obj, ['a', 'c' as keyof typeof obj])).toEqual({ a: 1 });
  });

  it('should return empty object for empty keys', () => {
    const obj = { a: 1 };
    expect(pick(obj, [])).toEqual({});
  });
});

describe('omit', () => {
  it('should omit specified keys', () => {
    const obj = { a: 1, b: 2, c: 3 };
    expect(omit(obj, ['b'])).toEqual({ a: 1, c: 3 });
  });

  it('should handle missing keys', () => {
    const obj = { a: 1, b: 2 };
    expect(omit(obj, ['c' as keyof typeof obj])).toEqual({ a: 1, b: 2 });
  });

  it('should return copy for empty keys', () => {
    const obj = { a: 1 };
    const result = omit(obj, []);
    expect(result).toEqual({ a: 1 });
    expect(result).not.toBe(obj);
  });
});

describe('groupBy', () => {
  it('should group by key', () => {
    const items = [
      { type: 'a', value: 1 },
      { type: 'b', value: 2 },
      { type: 'a', value: 3 },
    ];
    const result = groupBy(items, 'type');
    expect(result).toEqual({
      a: [
        { type: 'a', value: 1 },
        { type: 'a', value: 3 },
      ],
      b: [{ type: 'b', value: 2 }],
    });
  });

  it('should group by function', () => {
    const items = [1, 2, 3, 4, 5];
    const result = groupBy(items, (n) => (n % 2 === 0 ? 'even' : 'odd'));
    expect(result).toEqual({
      odd: [1, 3, 5],
      even: [2, 4],
    });
  });

  it('should handle empty array', () => {
    expect(groupBy([], 'key')).toEqual({});
  });
});

describe('uniqueBy', () => {
  it('should return unique items by key', () => {
    const items = [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
      { id: 1, name: 'c' },
    ];
    const result = uniqueBy(items, 'id');
    expect(result).toEqual([
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]);
  });

  it('should preserve first occurrence', () => {
    const items = [
      { id: 1, value: 'first' },
      { id: 1, value: 'second' },
    ];
    const result = uniqueBy(items, 'id');
    expect(result[0].value).toBe('first');
  });

  it('should handle empty array', () => {
    expect(uniqueBy([], 'id')).toEqual([]);
  });

  it('should handle all unique items', () => {
    const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
    expect(uniqueBy(items, 'id')).toEqual(items);
  });
});
