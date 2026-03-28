/**
 * Token Service Tests
 */

import { TokenService, createTokenService } from '../services/token.service';
import type { GenerateTokenInput } from '../services/token.service';

describe('TokenService', () => {
  let tokenService: TokenService;

  const testConfig = {
    accessTokenSecret: 'test-access-secret-key-min-32-chars!!',
    refreshTokenSecret: 'test-refresh-secret-key-min-32-chars!',
    accessTokenExpiresIn: '15m',
    refreshTokenExpiresIn: '7d',
    issuer: 'test-issuer',
    audience: 'test-audience',
  };

  const testInput: GenerateTokenInput = {
    userId: 'user-123',
    userType: 'administrator',
    sessionId: 'session-456',
  };

  beforeEach(() => {
    tokenService = new TokenService(testConfig);
  });

  describe('constructor', () => {
    it('should create instance with provided config', () => {
      expect(tokenService).toBeInstanceOf(TokenService);
    });

    it('should use accessTokenSecret as refreshTokenSecret if not provided', () => {
      const service = new TokenService({
        accessTokenSecret: 'shared-secret-key-minimum-32-chars!!',
      });
      expect(service).toBeInstanceOf(TokenService);
    });

    it('should use default expiration times if not provided', () => {
      const service = new TokenService({
        accessTokenSecret: 'test-secret-key-minimum-32-chars!!',
      });
      expect(service).toBeInstanceOf(TokenService);
    });
  });

  describe('createTokenService factory', () => {
    it('should create TokenService instance', () => {
      const service = createTokenService(testConfig);
      expect(service).toBeInstanceOf(TokenService);
    });
  });

  describe('generateAccessToken', () => {
    it('should generate a valid JWT access token', () => {
      const token = tokenService.generateAccessToken(testInput);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should include correct payload in token', () => {
      const token = tokenService.generateAccessToken(testInput);
      const decoded = tokenService.decodeToken(token);

      expect(decoded).not.toBeNull();
      expect(decoded?.sub).toBe(testInput.userId);
      expect(decoded?.userType).toBe(testInput.userType);
      expect(decoded?.sessionId).toBe(testInput.sessionId);
      expect(decoded?.type).toBe('access');
    });

    it('should include additional claims if provided', () => {
      const inputWithClaims: GenerateTokenInput = {
        ...testInput,
        claims: { customClaim: 'customValue' },
      };

      const token = tokenService.generateAccessToken(inputWithClaims);
      const decoded = tokenService.decodeToken(token);

      expect(decoded).toHaveProperty('customClaim', 'customValue');
    });

    it('should respect custom expiresIn option', () => {
      const token = tokenService.generateAccessToken(testInput, { expiresIn: '1h' });
      const decoded = tokenService.decodeToken(token);

      expect(decoded?.exp).toBeDefined();
      // Token should expire in ~1 hour (3600 seconds)
      const expectedExpiry = Math.floor(Date.now() / 1000) + 3600;
      expect(decoded?.exp).toBeGreaterThan(expectedExpiry - 10);
      expect(decoded?.exp).toBeLessThan(expectedExpiry + 10);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate refresh token with tokenId and expiresAt', () => {
      const result = tokenService.generateRefreshToken(testInput);

      expect(result.token).toBeDefined();
      expect(result.tokenId).toBeDefined();
      expect(result.expiresAt).toBeInstanceOf(Date);
    });

    it('should include refreshTokenId in payload', () => {
      const result = tokenService.generateRefreshToken(testInput);
      const decoded = tokenService.decodeToken(result.token);

      expect(decoded?.refreshTokenId).toBe(result.tokenId);
      expect(decoded?.type).toBe('refresh');
    });

    it('should set correct expiration date', () => {
      const result = tokenService.generateRefreshToken(testInput);

      // Default is 7 days
      const expectedExpiry = Date.now() + 7 * 24 * 60 * 60 * 1000;
      const tolerance = 5000; // 5 seconds tolerance

      expect(result.expiresAt.getTime()).toBeGreaterThan(expectedExpiry - tolerance);
      expect(result.expiresAt.getTime()).toBeLessThan(expectedExpiry + tolerance);
    });
  });

  describe('generateTokenPair', () => {
    it('should generate both access and refresh tokens', () => {
      const result = tokenService.generateTokenPair(testInput);

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.accessTokenExpiresAt).toBeInstanceOf(Date);
      expect(result.refreshTokenExpiresAt).toBeInstanceOf(Date);
      expect(result.refreshTokenId).toBeDefined();
    });

    it('should have access token expire before refresh token', () => {
      const result = tokenService.generateTokenPair(testInput);

      expect(result.accessTokenExpiresAt.getTime()).toBeLessThan(
        result.refreshTokenExpiresAt.getTime(),
      );
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify valid access token', () => {
      const token = tokenService.generateAccessToken(testInput);
      const payload = tokenService.verifyAccessToken(token);

      expect(payload.sub).toBe(testInput.userId);
      expect(payload.userType).toBe(testInput.userType);
      expect(payload.type).toBe('access');
    });

    it('should throw error for invalid token', () => {
      expect(() => tokenService.verifyAccessToken('invalid-token')).toThrow();
    });

    it('should throw error for refresh token used as access token', () => {
      const { token } = tokenService.generateRefreshToken(testInput);

      // Different secrets are used for access and refresh tokens,
      // so verification fails with signature error before type check
      expect(() => tokenService.verifyAccessToken(token)).toThrow();
    });

    it('should throw error for expired token', () => {
      const service = new TokenService({
        ...testConfig,
        accessTokenExpiresIn: '0s', // Immediately expired
      });

      const token = service.generateAccessToken(testInput);

      // Wait a bit for token to expire
      expect(() => service.verifyAccessToken(token)).toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify valid refresh token', () => {
      const { token } = tokenService.generateRefreshToken(testInput);
      const payload = tokenService.verifyRefreshToken(token);

      expect(payload.sub).toBe(testInput.userId);
      expect(payload.type).toBe('refresh');
    });

    it('should throw error for access token used as refresh token', () => {
      const token = tokenService.generateAccessToken(testInput);

      // Different secrets are used for access and refresh tokens,
      // so verification fails with signature error before type check
      expect(() => tokenService.verifyRefreshToken(token)).toThrow();
    });
  });

  describe('decodeToken', () => {
    it('should decode token without verification', () => {
      const token = tokenService.generateAccessToken(testInput);
      const decoded = tokenService.decodeToken(token);

      expect(decoded).not.toBeNull();
      expect(decoded?.sub).toBe(testInput.userId);
    });

    it('should return null for invalid token', () => {
      const decoded = tokenService.decodeToken('not-a-valid-jwt');

      expect(decoded).toBeNull();
    });
  });

  describe('extractBearerToken', () => {
    it('should extract token from Bearer header', () => {
      const token = 'some-jwt-token';
      const result = tokenService.extractBearerToken(`Bearer ${token}`);

      expect(result).toBe(token);
    });

    it('should return null for non-Bearer header', () => {
      expect(tokenService.extractBearerToken('Basic abc123')).toBeNull();
    });

    it('should return null for undefined header', () => {
      expect(tokenService.extractBearerToken(undefined)).toBeNull();
    });

    it('should return null for empty header', () => {
      expect(tokenService.extractBearerToken('')).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return false for valid non-expired token', () => {
      const token = tokenService.generateAccessToken(testInput);

      expect(tokenService.isTokenExpired(token)).toBe(false);
    });

    it('should return true for expired token', () => {
      const service = new TokenService({
        ...testConfig,
        accessTokenExpiresIn: '0s',
      });
      const token = service.generateAccessToken(testInput);

      expect(service.isTokenExpired(token)).toBe(true);
    });

    it('should return true for invalid token', () => {
      expect(tokenService.isTokenExpired('invalid')).toBe(true);
    });
  });

  describe('getTimeToExpiry', () => {
    it('should return positive seconds for valid token', () => {
      const token = tokenService.generateAccessToken(testInput);
      const ttl = tokenService.getTimeToExpiry(token);

      // Should be close to 15 minutes (900 seconds)
      expect(ttl).toBeGreaterThan(890);
      expect(ttl).toBeLessThanOrEqual(900);
    });

    it('should return 0 for expired token', () => {
      const service = new TokenService({
        ...testConfig,
        accessTokenExpiresIn: '0s',
      });
      const token = service.generateAccessToken(testInput);

      expect(service.getTimeToExpiry(token)).toBe(0);
    });

    it('should return 0 for invalid token', () => {
      expect(tokenService.getTimeToExpiry('invalid')).toBe(0);
    });
  });

  describe('createRefreshTokenRecord', () => {
    it('should create refresh token record with all required fields', () => {
      const tokenId = 'token-id-123';
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const record = tokenService.createRefreshTokenRecord(testInput, tokenId, expiresAt);

      expect(record.id).toBe(tokenId);
      expect(record.userId).toBe(testInput.userId);
      expect(record.userType).toBe(testInput.userType);
      expect(record.sessionId).toBe(testInput.sessionId);
      expect(record.isRevoked).toBe(false);
      expect(record.expiresAt).toBe(expiresAt);
      expect(record.createdAt).toBeInstanceOf(Date);
    });

    it('should include deviceHash if provided', () => {
      const tokenId = 'token-id-123';
      const expiresAt = new Date();
      const deviceHash = 'device-hash-456';

      const record = tokenService.createRefreshTokenRecord(
        testInput,
        tokenId,
        expiresAt,
        deviceHash,
      );

      expect(record.deviceHash).toBe(deviceHash);
    });
  });

  describe('rotateRefreshToken', () => {
    it('should generate new token pair from valid refresh token', () => {
      const { token: refreshToken } = tokenService.generateRefreshToken(testInput);
      const newPair = tokenService.rotateRefreshToken(refreshToken);

      expect(newPair.accessToken).toBeDefined();
      expect(newPair.refreshToken).toBeDefined();
      expect(newPair.refreshToken).not.toBe(refreshToken);
    });

    it('should preserve user info in rotated tokens', () => {
      const { token: refreshToken } = tokenService.generateRefreshToken(testInput);
      const newPair = tokenService.rotateRefreshToken(refreshToken);

      const decoded = tokenService.decodeToken(newPair.accessToken);
      expect(decoded?.sub).toBe(testInput.userId);
      expect(decoded?.userType).toBe(testInput.userType);
      expect(decoded?.sessionId).toBe(testInput.sessionId);
    });

    it('should throw error for invalid refresh token', () => {
      expect(() => tokenService.rotateRefreshToken('invalid-token')).toThrow();
    });

    it('should include additional claims if provided', () => {
      const { token: refreshToken } = tokenService.generateRefreshToken(testInput);
      const newPair = tokenService.rotateRefreshToken(refreshToken, { newClaim: 'value' });

      const decoded = tokenService.decodeToken(newPair.accessToken);
      expect(decoded).toHaveProperty('newClaim', 'value');
    });
  });

  describe('fromEnv', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('should create TokenService from environment variables', () => {
      process.env['JWT_SECRET'] = 'env-secret-key-minimum-32-characters!';

      const service = TokenService.fromEnv();
      expect(service).toBeInstanceOf(TokenService);
    });

    it('should throw error if JWT_SECRET is not set', () => {
      delete process.env['JWT_SECRET'];

      expect(() => TokenService.fromEnv()).toThrow('JWT_SECRET environment variable is required');
    });

    it('should use optional environment variables if set', () => {
      process.env['JWT_SECRET'] = 'env-secret-key-minimum-32-characters!';
      process.env['JWT_REFRESH_SECRET'] = 'refresh-secret-key-min-32-chars!!';
      process.env['JWT_ACCESS_EXPIRES_IN'] = '30m';
      process.env['JWT_REFRESH_EXPIRES_IN'] = '14d';
      process.env['JWT_ISSUER'] = 'test-issuer';
      process.env['JWT_AUDIENCE'] = 'test-audience';

      const service = TokenService.fromEnv();
      expect(service).toBeInstanceOf(TokenService);

      // Verify the token uses the configured expiration
      const token = service.generateAccessToken(testInput);
      const ttl = service.getTimeToExpiry(token);
      expect(ttl).toBeGreaterThan(1790); // ~30 minutes
      expect(ttl).toBeLessThanOrEqual(1800);
    });
  });
});
