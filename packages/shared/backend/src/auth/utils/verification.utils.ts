/**
 * Verification Utilities
 *
 * Provides secure token generation and verification for email verification,
 * password reset, phone verification, and other verification flows.
 */

import {
  generateToken as generateRandomToken,
  hashSHA256,
  timingSafeEqual,
  generateOTP as generateRandomOTP,
} from '../../utils/encryption';
import type {
  VerificationToken,
  VerificationTokenType,
  VerificationTokenOptions,
  IVerificationService,
} from '../types/auth.types';

/**
 * Default expiration times in seconds for each token type
 */
const DEFAULT_EXPIRATIONS: Record<VerificationTokenType, number> = {
  email_verification: 24 * 60 * 60, // 24 hours
  password_reset: 60 * 60, // 1 hour
  phone_verification: 5 * 60, // 5 minutes
  email_change: 60 * 60, // 1 hour
  account_deletion: 24 * 60 * 60, // 24 hours
};

/**
 * Default token lengths in bytes for each token type
 */
const DEFAULT_TOKEN_LENGTHS: Record<VerificationTokenType, number> = {
  email_verification: 32,
  password_reset: 32,
  phone_verification: 6, // OTP style
  email_change: 32,
  account_deletion: 32,
};

/**
 * Verification Service
 *
 * Handles generation and verification of secure tokens for various
 * verification flows.
 */
export class VerificationService implements IVerificationService {
  /**
   * Generate a verification token
   *
   * @param type Token type
   * @param userId User ID
   * @param options Optional configuration
   * @returns Token with plain value and hash
   */
  generateToken(
    type: VerificationTokenType,
    userId: string,
    options?: VerificationTokenOptions,
  ): VerificationToken {
    const expiresIn = options?.expiresIn || this.getDefaultExpiration(type);
    const tokenLength = options?.tokenLength || DEFAULT_TOKEN_LENGTHS[type];

    // For phone verification, use numeric OTP
    const isOTP = type === 'phone_verification';
    const token = isOTP ? this.generateOTP(tokenLength) : generateRandomToken(tokenLength);

    const hash = this.hashToken(token);
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    return {
      token,
      hash,
      type,
      userId,
      expiresAt,
    };
  }

  /**
   * Generate email verification token
   */
  generateEmailVerificationToken(
    userId: string,
    email: string,
    options?: VerificationTokenOptions,
  ): VerificationToken {
    const token = this.generateToken('email_verification', userId, options);
    return { ...token, email };
  }

  /**
   * Generate password reset token
   */
  generatePasswordResetToken(
    userId: string,
    email: string,
    options?: VerificationTokenOptions,
  ): VerificationToken {
    const token = this.generateToken('password_reset', userId, options);
    return { ...token, email };
  }

  /**
   * Generate phone verification token (OTP)
   */
  generatePhoneVerificationToken(
    userId: string,
    phone: string,
    options?: VerificationTokenOptions,
  ): VerificationToken {
    const token = this.generateToken('phone_verification', userId, options);
    return { ...token, phone };
  }

  /**
   * Generate email change token
   */
  generateEmailChangeToken(
    userId: string,
    newEmail: string,
    options?: VerificationTokenOptions,
  ): VerificationToken {
    const token = this.generateToken('email_change', userId, options);
    return { ...token, email: newEmail, metadata: { newEmail } };
  }

  /**
   * Generate account deletion token
   */
  generateAccountDeletionToken(
    userId: string,
    options?: VerificationTokenOptions,
  ): VerificationToken {
    return this.generateToken('account_deletion', userId, options);
  }

  /**
   * Verify a token against its stored hash
   *
   * @param hash Stored hash
   * @param inputToken User-provided token
   * @returns Whether the token matches
   */
  verifyToken(hash: string, inputToken: string): boolean {
    const inputHash = this.hashToken(inputToken);
    return timingSafeEqual(hash, inputHash);
  }

  /**
   * Hash a token for storage
   *
   * @param token Plain token
   * @returns Hashed token
   */
  hashToken(token: string): string {
    return hashSHA256(token);
  }

  /**
   * Check if a token has expired
   *
   * @param expiresAt Expiration timestamp
   * @returns Whether the token is expired
   */
  isExpired(expiresAt: Date): boolean {
    return new Date() >= expiresAt;
  }

  /**
   * Generate a numeric OTP code
   *
   * @param length Number of digits (default: 6)
   * @returns Numeric OTP string
   */
  generateOTP(length: number = 6): string {
    return generateRandomOTP(length);
  }

  /**
   * Get default expiration time for a token type
   *
   * @param type Token type
   * @returns Expiration time in seconds
   */
  getDefaultExpiration(type: VerificationTokenType): number {
    return DEFAULT_EXPIRATIONS[type];
  }

  /**
   * Validate token format (basic validation)
   */
  isValidTokenFormat(token: string, type: VerificationTokenType): boolean {
    if (!token || typeof token !== 'string') {
      return false;
    }

    if (type === 'phone_verification') {
      // OTP should be numeric
      return /^\d{4,8}$/.test(token);
    }

    // Other tokens should be hex strings
    return /^[a-f0-9]{32,128}$/i.test(token);
  }

  /**
   * Create a URL-safe token (for email links)
   */
  generateUrlSafeToken(length: number = 32): string {
    const token = generateRandomToken(length);
    // Already hex encoded, which is URL safe
    return token;
  }
}

/**
 * Export singleton instance
 */
let verificationServiceInstance: VerificationService | null = null;

export function getVerificationService(): VerificationService {
  if (!verificationServiceInstance) {
    verificationServiceInstance = new VerificationService();
  }
  return verificationServiceInstance;
}

/**
 * Factory function
 */
export function createVerificationService(): VerificationService {
  return new VerificationService();
}

/**
 * Convenience functions for common operations
 */
export const generateEmailVerificationToken = (
  userId: string,
  email: string,
  options?: VerificationTokenOptions,
): VerificationToken => {
  return getVerificationService().generateEmailVerificationToken(userId, email, options);
};

export const generatePasswordResetToken = (
  userId: string,
  email: string,
  options?: VerificationTokenOptions,
): VerificationToken => {
  return getVerificationService().generatePasswordResetToken(userId, email, options);
};

export const generatePhoneVerificationOTP = (
  userId: string,
  phone: string,
  options?: VerificationTokenOptions,
): VerificationToken => {
  return getVerificationService().generatePhoneVerificationToken(userId, phone, options);
};

export const verifyToken = (hash: string, inputToken: string): boolean => {
  return getVerificationService().verifyToken(hash, inputToken);
};

export const isTokenExpired = (expiresAt: Date): boolean => {
  return getVerificationService().isExpired(expiresAt);
};
