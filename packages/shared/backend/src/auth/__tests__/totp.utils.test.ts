/**
 * TOTP Utils Tests
 */

import { TOTPService, getTOTPService, createTOTPService } from '../utils/totp.utils';

describe('TOTPService', () => {
  let totpService: TOTPService;

  beforeEach(() => {
    totpService = new TOTPService();
  });

  describe('constructor', () => {
    it('should create instance with default config', () => {
      expect(totpService).toBeInstanceOf(TOTPService);
    });
  });

  describe('getTOTPService singleton', () => {
    it('should return same instance', () => {
      const service1 = getTOTPService();
      const service2 = getTOTPService();

      expect(service1).toBe(service2);
    });
  });

  describe('createTOTPService factory', () => {
    it('should create new instance each time', () => {
      const service1 = createTOTPService();
      const service2 = createTOTPService();

      expect(service1).not.toBe(service2);
    });
  });

  describe('generateSecret', () => {
    it('should generate secret with all required fields', async () => {
      const result = await totpService.generateSecret({
        issuer: 'TestApp',
        accountName: 'user@example.com',
      });

      expect(result.secret).toBeDefined();
      expect(typeof result.secret).toBe('string');
      expect(result.uri).toContain('otpauth://totp/');
      expect(result.uri).toContain('TestApp');
      // Email is URL encoded, so @ becomes %40
      expect(result.uri).toContain('user%40example.com');
      expect(result.qrCodeDataUrl).toContain('data:image/png;base64,');
    });

    it('should include issuer in URI', async () => {
      const result = await totpService.generateSecret({
        issuer: 'MyApp',
        accountName: 'test@test.com',
      });

      expect(result.uri).toContain('issuer=MyApp');
    });

    it('should generate different secrets each time', async () => {
      const result1 = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });
      const result2 = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      expect(result1.secret).not.toBe(result2.secret);
    });

    it('should generate base32 encoded secret', async () => {
      const result = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      // Base32 only contains these characters
      expect(result.secret).toMatch(/^[A-Z2-7]+=*$/);
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', async () => {
      const { secret } = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      // Generate a valid token using the same library
      const { authenticator } = await import('otplib');
      const validToken = authenticator.generate(secret);

      const isValid = totpService.verifyToken(secret, validToken);
      expect(isValid).toBe(true);
    });

    it('should reject invalid token', async () => {
      const { secret } = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      const isValid = totpService.verifyToken(secret, '000000');
      expect(isValid).toBe(false);
    });

    it('should reject wrong length token', async () => {
      const { secret } = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      const isValid = totpService.verifyToken(secret, '12345'); // 5 digits instead of 6
      expect(isValid).toBe(false);
    });

    it('should handle window tolerance', async () => {
      // Create service with larger window
      const service = new TOTPService({ window: 2 });
      const { secret } = await service.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      const { authenticator } = await import('otplib');
      const validToken = authenticator.generate(secret);

      // Should still work with window tolerance
      const isValid = service.verifyToken(secret, validToken, 2);
      expect(isValid).toBe(true);
    });
  });

  describe('generateRecoveryCodes', () => {
    it('should generate specified number of recovery codes', () => {
      const codes = totpService.generateRecoveryCodes(10);

      expect(codes).toHaveLength(10);
    });

    it('should default to 10 codes', () => {
      const codes = totpService.generateRecoveryCodes();

      expect(codes).toHaveLength(10);
    });

    it('should generate codes with correct format', () => {
      const codes = totpService.generateRecoveryCodes(5);

      codes.forEach((code) => {
        expect(code.code).toBeDefined();
        expect(code.hash).toBeDefined();
        expect(code.usedAt).toBeUndefined();
        // Code format: XXXX-XXXX-XXXX (12 chars + 2 dashes)
        expect(code.code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
      });
    });

    it('should generate unique codes', () => {
      const codes = totpService.generateRecoveryCodes(20);
      const uniqueCodes = new Set(codes.map((c) => c.code));

      expect(uniqueCodes.size).toBe(20);
    });

    it('should generate unique hashes', () => {
      const codes = totpService.generateRecoveryCodes(20);
      const uniqueHashes = new Set(codes.map((c) => c.hash));

      expect(uniqueHashes.size).toBe(20);
    });
  });

  describe('hashRecoveryCode', () => {
    it('should hash recovery code consistently', () => {
      const code = 'ABCD-EFGH-IJKL';
      const hash1 = totpService.hashRecoveryCode(code);
      const hash2 = totpService.hashRecoveryCode(code);

      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different codes', () => {
      const hash1 = totpService.hashRecoveryCode('AAAA-BBBB-CCCC');
      const hash2 = totpService.hashRecoveryCode('DDDD-EEEE-FFFF');

      expect(hash1).not.toBe(hash2);
    });

    it('should normalize input (remove dashes, uppercase)', () => {
      const hash1 = totpService.hashRecoveryCode('abcd-efgh-ijkl');
      const hash2 = totpService.hashRecoveryCode('ABCDEFGHIJKL');

      expect(hash1).toBe(hash2);
    });
  });

  describe('verifyRecoveryCode', () => {
    it('should verify correct recovery code', () => {
      const codes = totpService.generateRecoveryCodes(1);
      const { code, hash } = codes[0]!;

      const isValid = totpService.verifyRecoveryCode(hash, code);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect recovery code', () => {
      const codes = totpService.generateRecoveryCodes(1);
      const { hash } = codes[0]!;

      const isValid = totpService.verifyRecoveryCode(hash, 'XXXX-XXXX-XXXX');
      expect(isValid).toBe(false);
    });

    it('should handle case insensitive input', () => {
      const codes = totpService.generateRecoveryCodes(1);
      const { code, hash } = codes[0]!;

      const isValid = totpService.verifyRecoveryCode(hash, code.toLowerCase());
      expect(isValid).toBe(true);
    });

    it('should handle input without dashes', () => {
      const codes = totpService.generateRecoveryCodes(1);
      const { code, hash } = codes[0]!;

      const codeWithoutDashes = code.replace(/-/g, '');
      const isValid = totpService.verifyRecoveryCode(hash, codeWithoutDashes);
      expect(isValid).toBe(true);
    });
  });

  describe('issuer configuration', () => {
    it('should include issuer from generateSecret config', async () => {
      const result = await totpService.generateSecret({
        issuer: 'CustomIssuer',
        accountName: 'user@example.com',
      });

      expect(result.uri).toContain('issuer=CustomIssuer');
    });

    it('should use default TOTP settings', async () => {
      const { secret } = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      // Generate token with default 6 digits
      const { authenticator } = await import('otplib');
      const token = authenticator.generate(secret);

      expect(token).toHaveLength(6);
    });

    it('should include period=30 in URI by default', async () => {
      const result = await totpService.generateSecret({
        issuer: 'App',
        accountName: 'user@example.com',
      });

      expect(result.uri).toContain('period=30');
    });
  });

  describe('edge cases', () => {
    it('should handle special characters in account name', async () => {
      const result = await totpService.generateSecret({
        issuer: 'MyApp',
        accountName: 'user+test@example.com',
      });

      expect(result.uri).toBeDefined();
      expect(result.secret).toBeDefined();
    });

    it('should handle unicode in issuer', async () => {
      const result = await totpService.generateSecret({
        issuer: '我的应用',
        accountName: 'user@example.com',
      });

      expect(result.uri).toBeDefined();
      expect(result.secret).toBeDefined();
    });

    it('should handle empty window (strict verification)', () => {
      const service = new TOTPService({ window: 0 });
      expect(service).toBeInstanceOf(TOTPService);
    });
  });
});
