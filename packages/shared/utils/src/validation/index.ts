/**
 * Validation utility functions
 * @module @boilerplate/shared-utils/validation
 */

/**
 * Validate email format
 * @example
 * isValidEmail('user@example.com') // true
 * isValidEmail('invalid-email') // false
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate MongoDB ObjectId format (24 hex characters)
 * @example
 * isValidObjectId('507f1f77bcf86cd799439011') // true
 * isValidObjectId('invalid') // false
 */
export function isValidObjectId(id: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(id);
}

/**
 * Validate UUID format (versions 1-5)
 * @example
 * isValidUUID('550e8400-e29b-41d4-a716-446655440000') // true
 * isValidUUID('invalid-uuid') // false
 */
export function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

/**
 * Validate Turkish phone number
 * Accepts formats: +905551234567, 05551234567, 5551234567
 * @example
 * isValidTurkishPhone('+905551234567') // true
 * isValidTurkishPhone('05551234567') // true
 * isValidTurkishPhone('555 123 45 67') // true (spaces allowed)
 */
export function isValidTurkishPhone(phone: string): boolean {
  const phoneRegex = /^(\+90|0)?5\d{9}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}

/**
 * Validate URL format
 * @example
 * isValidUrl('https://example.com') // true
 * isValidUrl('not-a-url') // false
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate Turkish TCKN (National ID)
 * @example
 * isValidTCKN('12345678901') // validates checksum
 */
export function isValidTCKN(tckn: string): boolean {
  if (!/^\d{11}$/.test(tckn)) return false;
  if (tckn[0] === '0') return false;

  const digits = tckn.split('').map(Number);

  // 10th digit validation
  const oddSum =
    (digits[0] ?? 0) + (digits[2] ?? 0) + (digits[4] ?? 0) + (digits[6] ?? 0) + (digits[8] ?? 0);
  const evenSum = (digits[1] ?? 0) + (digits[3] ?? 0) + (digits[5] ?? 0) + (digits[7] ?? 0);
  const check10 = (oddSum * 7 - evenSum) % 10;
  if (check10 < 0 || check10 !== digits[9]) return false;

  // 11th digit validation
  const sumFirst10 = digits.slice(0, 10).reduce((a, b) => a + b, 0);
  const check11 = sumFirst10 % 10;
  if (check11 !== digits[10]) return false;

  return true;
}
