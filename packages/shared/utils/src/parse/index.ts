/**
 * Parsing utility functions
 * @module @boilerplate/shared-utils/parse
 */

/**
 * Safely parse a JSON string, returning a fallback value on error
 * @example
 * safeJsonParse('{"a": 1}', {}) // { a: 1 }
 * safeJsonParse('invalid json', {}) // {}
 * safeJsonParse(null, []) // []
 */
export function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/**
 * Parse a string to number, returning fallback if invalid
 * @example
 * parseNumber('123', 0) // 123
 * parseNumber('abc', 0) // 0
 * parseNumber('12.34', 0) // 12.34
 */
export function parseNumber(value: unknown, fallback: number): number {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value !== 'string') return fallback;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

/**
 * Parse a string to boolean
 * @example
 * parseBoolean('true') // true
 * parseBoolean('1') // true
 * parseBoolean('false') // false
 * parseBoolean('0') // false
 * parseBoolean('invalid', false) // false
 */
export function parseBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.toLowerCase().trim();
    if (['true', '1', 'yes', 'on'].includes(lower)) return true;
    if (['false', '0', 'no', 'off'].includes(lower)) return false;
  }
  if (typeof value === 'number') return value !== 0;
  return fallback;
}
