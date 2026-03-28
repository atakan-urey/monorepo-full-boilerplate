/**
 * ID generation utility functions
 * @module @boilerplate/shared-utils/id
 */

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Generate a random alphanumeric ID
 * @example
 * generateId() // 'aB3dEf7hIj2L' (12 characters by default)
 * generateId(8) // 'xY4zW9pQ' (8 characters)
 */
export function generateId(length = 12): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += ALPHANUMERIC.charAt(Math.floor(Math.random() * ALPHANUMERIC.length));
  }
  return result;
}

/**
 * Generate a random string (alias for generateId)
 * @example
 * randomString(10) // 'Xy4Zw9PqRs'
 */
export function randomString(length = 10): string {
  return generateId(length);
}

/**
 * Generate a short unique ID based on timestamp and random suffix
 * Useful for creating unique but somewhat sequential IDs
 * @example
 * generateShortId() // 'lxyz1abc' (timestamp base36 + random)
 */
export function generateShortId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 6);
  return timestamp + randomPart;
}

/**
 * Generate a UUID v4 (random)
 * @example
 * generateUUID() // '550e8400-e29b-41d4-a716-446655440000'
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Generate a prefixed ID (useful for entity identification)
 * @example
 * generatePrefixedId('user') // 'user_aB3dEf7hIj2L'
 * generatePrefixedId('order', 8) // 'order_xY4zW9pQ'
 */
export function generatePrefixedId(prefix: string, length = 12): string {
  return `${prefix}_${generateId(length)}`;
}
