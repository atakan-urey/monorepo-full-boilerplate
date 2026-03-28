/**
 * TOTP (Time-based One-Time Password) Utilities
 *
 * Provides TOTP generation and verification for authenticator apps,
 * along with recovery code management.
 */

import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { hashSHA256, generateToken, timingSafeEqual } from '../../utils/encryption';
import type { TOTPSecret, TOTPConfig, RecoveryCode, ITOTPService } from '../types/auth.types';

/**
 * Default TOTP configuration
 */
const DEFAULT_TOTP_CONFIG = {
  algorithm: 'SHA1' as const,
  digits: 6 as const,
  period: 30,
};

/**
 * TOTP Service
 *
 * Handles TOTP secret generation, token verification, and recovery codes.
 */
export class TOTPService implements ITOTPService {
  constructor() {
    // Configure otplib defaults
    authenticator.options = {
      digits: 6,
      step: 30,
    };
  }

  /**
   * Generate a new TOTP secret with QR code
   */
  async generateSecret(config: TOTPConfig): Promise<TOTPSecret> {
    const { issuer, accountName } = {
      ...DEFAULT_TOTP_CONFIG,
      ...config,
    };

    // Generate secret
    const secret = authenticator.generateSecret();

    // Build otpauth URI
    const uri = authenticator.keyuri(accountName, issuer, secret);

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(uri, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 200,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });

    return {
      secret,
      uri,
      qrCodeDataUrl,
    };
  }

  /**
   * Verify a TOTP token
   *
   * @param secret Base32 encoded secret
   * @param token User-provided token
   * @param windowSize Number of periods to check before/after current (default: 1)
   */
  verifyToken(secret: string, token: string, windowSize: number = 1): boolean {
    try {
      // Normalize token (remove spaces, ensure digits only)
      const normalizedToken = token.replace(/\s/g, '');

      if (!/^\d{6,8}$/.test(normalizedToken)) {
        return false;
      }

      // Use otplib's verify with configurable window
      const previousWindow = authenticator.options.window;
      authenticator.options = { ...authenticator.options, window: windowSize };

      const isValid = authenticator.verify({
        token: normalizedToken,
        secret,
      });

      // Restore previous window
      if (previousWindow !== undefined) {
        authenticator.options = { ...authenticator.options, window: previousWindow };
      }

      return isValid;
    } catch {
      return false;
    }
  }

  /**
   * Generate the current TOTP token (for testing)
   */
  generateCurrentToken(secret: string): string {
    return authenticator.generate(secret);
  }

  /**
   * Generate recovery codes
   *
   * @param count Number of codes to generate (default: 10)
   */
  generateRecoveryCodes(count: number = 10): RecoveryCode[] {
    const codes: RecoveryCode[] = [];

    for (let i = 0; i < count; i++) {
      // Generate 12-character code in format XXXX-XXXX-XXXX
      const rawCode = generateToken(6); // 12 hex chars
      const formattedCode =
        `${rawCode.slice(0, 4)}-${rawCode.slice(4, 8)}-${rawCode.slice(8, 12)}`.toUpperCase();

      codes.push({
        code: formattedCode,
        hash: this.hashRecoveryCode(formattedCode),
      });
    }

    return codes;
  }

  /**
   * Hash a recovery code for storage
   */
  hashRecoveryCode(code: string): string {
    // Normalize: remove dashes and convert to uppercase
    const normalized = code.replace(/-/g, '').toUpperCase();
    return hashSHA256(normalized);
  }

  /**
   * Verify a recovery code
   *
   * @param hash Stored hash
   * @param inputCode User-provided code
   */
  verifyRecoveryCode(hash: string, inputCode: string): boolean {
    const inputHash = this.hashRecoveryCode(inputCode);
    return timingSafeEqual(hash, inputHash);
  }

  /**
   * Get remaining seconds until next TOTP period
   */
  getRemainingSeconds(): number {
    const period = authenticator.options.step || 30;
    return period - (Math.floor(Date.now() / 1000) % period);
  }
}

/**
 * Export singleton instance
 */
let totpServiceInstance: TOTPService | null = null;

export function getTOTPService(): TOTPService {
  if (!totpServiceInstance) {
    totpServiceInstance = new TOTPService();
  }
  return totpServiceInstance;
}

/**
 * Factory function
 */
export function createTOTPService(): TOTPService {
  return new TOTPService();
}
