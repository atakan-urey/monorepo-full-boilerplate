/**
 * Verification Utils Tests
 */

import {
  VerificationService,
  getVerificationService,
  createVerificationService,
  generateEmailVerificationToken,
  generatePasswordResetToken,
  generatePhoneVerificationOTP,
  verifyToken,
  isTokenExpired,
} from '../utils/verification.utils';
import type { VerificationTokenType } from '../types/auth.types';

describe('VerificationService', () => {
  let verificationService: VerificationService;

  beforeEach(() => {
    verificationService = new VerificationService();
  });

  describe('constructor', () => {
    it('should create instance with default config', () => {
      expect(verificationService).toBeInstanceOf(VerificationService);
    });

    it('should accept custom config', () => {
      const service = new VerificationService({
        tokenLength: 64,
        otpLength: 8,
      });
      expect(service).toBeInstanceOf(VerificationService);
    });
  });

  describe('getVerificationService singleton', () => {
    it('should return same instance', () => {
      const service1 = getVerificationService();
      const service2 = getVerificationService();

      expect(service1).toBe(service2);
    });
  });

  describe('createVerificationService factory', () => {
    it('should create new instance each time', () => {
      const service1 = createVerificationService();
      const service2 = createVerificationService();

      expect(service1).not.toBe(service2);
    });
  });

  describe('generateToken', () => {
    const tokenTypes: VerificationTokenType[] = [
      'email_verification',
      'password_reset',
      'phone_verification',
      'email_change',
    ];

    tokenTypes.forEach((type) => {
      describe(`for ${type}`, () => {
        it('should generate token with all required fields', () => {
          const result = verificationService.generateToken(type, 'user-123');

          expect(result.token).toBeDefined();
          expect(result.hash).toBeDefined();
          expect(result.type).toBe(type);
          expect(result.userId).toBe('user-123');
          expect(result.expiresAt).toBeInstanceOf(Date);
        });

        it('should generate different tokens each time', () => {
          const result1 = verificationService.generateToken(type, 'user-123');
          const result2 = verificationService.generateToken(type, 'user-123');

          expect(result1.token).not.toBe(result2.token);
          expect(result1.hash).not.toBe(result2.hash);
        });

        it('should set correct expiration', () => {
          const result = verificationService.generateToken(type, 'user-123');
          const expectedExpiration = verificationService.getDefaultExpiration(type);
          const expectedExpiresAt = Date.now() + expectedExpiration * 1000;
          const tolerance = 5000; // 5 seconds

          expect(result.expiresAt.getTime()).toBeGreaterThan(expectedExpiresAt - tolerance);
          expect(result.expiresAt.getTime()).toBeLessThan(expectedExpiresAt + tolerance);
        });
      });
    });

    it('should accept custom expiration', () => {
      const customExpiration = 3600; // 1 hour
      const result = verificationService.generateToken('email_verification', 'user-123', {
        expiresIn: customExpiration,
      });

      const expectedExpiresAt = Date.now() + customExpiration * 1000;
      const tolerance = 5000;

      expect(result.expiresAt.getTime()).toBeGreaterThan(expectedExpiresAt - tolerance);
      expect(result.expiresAt.getTime()).toBeLessThan(expectedExpiresAt + tolerance);
    });
  });

  describe('hashToken', () => {
    it('should hash token consistently', () => {
      const token = 'test-token-123';
      const hash1 = verificationService.hashToken(token);
      const hash2 = verificationService.hashToken(token);

      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different tokens', () => {
      const hash1 = verificationService.hashToken('token1');
      const hash2 = verificationService.hashToken('token2');

      expect(hash1).not.toBe(hash2);
    });

    it('should produce hex string', () => {
      const hash = verificationService.hashToken('test-token');
      expect(hash).toMatch(/^[a-f0-9]+$/);
    });
  });

  describe('verifyToken', () => {
    it('should verify correct token', () => {
      const result = verificationService.generateToken('email_verification', 'user-123');
      const isValid = verificationService.verifyToken(result.hash, result.token);

      expect(isValid).toBe(true);
    });

    it('should reject incorrect token', () => {
      const result = verificationService.generateToken('email_verification', 'user-123');
      const isValid = verificationService.verifyToken(result.hash, 'wrong-token');

      expect(isValid).toBe(false);
    });

    it('should reject if hash is modified', () => {
      const result = verificationService.generateToken('email_verification', 'user-123');
      const isValid = verificationService.verifyToken('modified-hash', result.token);

      expect(isValid).toBe(false);
    });
  });

  describe('isExpired', () => {
    it('should return false for future date', () => {
      const futureDate = new Date(Date.now() + 60000); // 1 minute in future
      expect(verificationService.isExpired(futureDate)).toBe(false);
    });

    it('should return true for past date', () => {
      const pastDate = new Date(Date.now() - 60000); // 1 minute in past
      expect(verificationService.isExpired(pastDate)).toBe(true);
    });

    it('should return true for current time (boundary)', () => {
      const now = new Date();
      // Allow small tolerance for execution time
      expect(verificationService.isExpired(now)).toBe(true);
    });
  });

  describe('generateOTP', () => {
    it('should generate OTP with default length (6)', () => {
      const otp = verificationService.generateOTP();
      expect(otp).toHaveLength(6);
      expect(otp).toMatch(/^\d+$/);
    });

    it('should generate OTP with custom length', () => {
      const otp = verificationService.generateOTP(8);
      expect(otp).toHaveLength(8);
      expect(otp).toMatch(/^\d+$/);
    });

    it('should generate different OTPs', () => {
      const otps = new Set<string>();
      for (let i = 0; i < 100; i++) {
        otps.add(verificationService.generateOTP());
      }
      // Should have high uniqueness (allowing some collisions for short OTPs)
      expect(otps.size).toBeGreaterThan(90);
    });
  });

  describe('getDefaultExpiration', () => {
    it('should return 24 hours for email_verification', () => {
      const expiration = verificationService.getDefaultExpiration('email_verification');
      expect(expiration).toBe(24 * 60 * 60); // 24 hours in seconds
    });

    it('should return 1 hour for password_reset', () => {
      const expiration = verificationService.getDefaultExpiration('password_reset');
      expect(expiration).toBe(60 * 60); // 1 hour in seconds
    });

    it('should return 5 minutes for phone_verification', () => {
      const expiration = verificationService.getDefaultExpiration('phone_verification');
      expect(expiration).toBe(5 * 60); // 5 minutes in seconds
    });

    it('should return 1 hour for email_change', () => {
      const expiration = verificationService.getDefaultExpiration('email_change');
      expect(expiration).toBe(60 * 60); // 1 hour in seconds
    });
  });
});

describe('Standalone functions', () => {
  describe('generateEmailVerificationToken', () => {
    it('should generate email verification token', () => {
      const result = generateEmailVerificationToken('user-123', 'user@example.com');

      expect(result.type).toBe('email_verification');
      expect(result.userId).toBe('user-123');
      expect(result.token).toBeDefined();
      expect(result.hash).toBeDefined();
    });

    it('should accept custom expiration', () => {
      const result = generateEmailVerificationToken('user-123', 'user@example.com', {
        expiresIn: 3600,
      });

      const expectedExpiresAt = Date.now() + 3600 * 1000;
      const tolerance = 5000;

      expect(result.expiresAt.getTime()).toBeGreaterThan(expectedExpiresAt - tolerance);
      expect(result.expiresAt.getTime()).toBeLessThan(expectedExpiresAt + tolerance);
    });
  });

  describe('generatePasswordResetToken', () => {
    it('should generate password reset token', () => {
      const result = generatePasswordResetToken('user-123', 'user@example.com');

      expect(result.type).toBe('password_reset');
      expect(result.userId).toBe('user-123');
      expect(result.token).toBeDefined();
      expect(result.hash).toBeDefined();
    });

    it('should have 1 hour expiration by default', () => {
      const result = generatePasswordResetToken('user-123', 'user@example.com');

      const expectedExpiresAt = Date.now() + 60 * 60 * 1000; // 1 hour
      const tolerance = 5000;

      expect(result.expiresAt.getTime()).toBeGreaterThan(expectedExpiresAt - tolerance);
      expect(result.expiresAt.getTime()).toBeLessThan(expectedExpiresAt + tolerance);
    });
  });

  describe('generatePhoneVerificationOTP', () => {
    it('should generate phone verification OTP', () => {
      const result = generatePhoneVerificationOTP('user-123', '+905551234567');

      expect(result.type).toBe('phone_verification');
      expect(result.userId).toBe('user-123');
      expect(result.token).toMatch(/^\d{6}$/); // 6 digit OTP
    });

    it('should have 5 minute expiration by default', () => {
      const result = generatePhoneVerificationOTP('user-123', '+905551234567');

      const expectedExpiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
      const tolerance = 5000;

      expect(result.expiresAt.getTime()).toBeGreaterThan(expectedExpiresAt - tolerance);
      expect(result.expiresAt.getTime()).toBeLessThan(expectedExpiresAt + tolerance);
    });
  });

  describe('verifyToken', () => {
    it('should verify token correctly', () => {
      const { token, hash } = generateEmailVerificationToken('user-123');

      expect(verifyToken(hash, token)).toBe(true);
      expect(verifyToken(hash, 'wrong-token')).toBe(false);
    });
  });

  describe('isTokenExpired', () => {
    it('should check expiration correctly', () => {
      const futureDate = new Date(Date.now() + 60000);
      const pastDate = new Date(Date.now() - 60000);

      expect(isTokenExpired(futureDate)).toBe(false);
      expect(isTokenExpired(pastDate)).toBe(true);
    });
  });
});

describe('Token length and OTP generation', () => {
  it('should generate token with correct default length', () => {
    const service = new VerificationService();
    const result = service.generateToken('email_verification', 'user-123');

    // Default token length is 32 bytes = 64 hex characters
    expect(result.token.length).toBe(64);
  });

  it('should generate OTP with default length of 6', () => {
    const service = new VerificationService();
    const otp = service.generateOTP();

    expect(otp).toHaveLength(6);
  });

  it('should generate OTP with custom length', () => {
    const service = new VerificationService();
    const otp = service.generateOTP(8);

    expect(otp).toHaveLength(8);
  });

  it('should use custom token length when provided in options', () => {
    const service = new VerificationService();
    const result = service.generateToken('email_verification', 'user-123', {
      tokenLength: 16,
    });

    // 16 bytes = 32 hex characters
    expect(result.token.length).toBe(32);
  });
});
