/**
 * Token Service
 *
 * Enhanced JWT service with session-aware tokens, refresh token tracking,
 * and support for multiple user types.
 */

import jwt, { type JwtPayload as BaseJwtPayload, type SignOptions } from 'jsonwebtoken';
import type { StringValue } from 'ms';
import { generateToken } from '../../utils/encryption';
import type {
  UserType,
  TokenOptions,
  TokenPairWithMeta,
  RefreshTokenRecord,
} from '../types/auth.types';

/**
 * JWT payload structure for auth tokens
 */
export interface AuthJwtPayload extends BaseJwtPayload {
  /** User ID */
  sub: string;
  /** User type (administrator, customer, user) */
  userType: UserType;
  /** Session ID */
  sessionId: string;
  /** Refresh token ID (only in refresh tokens) */
  refreshTokenId?: string;
  /** Token type */
  type: 'access' | 'refresh';
}

/**
 * Token service configuration
 */
export interface TokenServiceConfig {
  /** JWT secret for access tokens */
  accessTokenSecret: string;
  /** JWT secret for refresh tokens (defaults to accessTokenSecret) */
  refreshTokenSecret?: string;
  /** Access token expiration (default: '15m') */
  accessTokenExpiresIn?: string | number;
  /** Refresh token expiration (default: '7d') */
  refreshTokenExpiresIn?: string | number;
  /** Token issuer */
  issuer?: string;
  /** Token audience */
  audience?: string;
}

/**
 * Token generation input
 */
export interface GenerateTokenInput {
  /** User ID */
  userId: string;
  /** User type */
  userType: UserType;
  /** Session ID */
  sessionId: string;
  /** Additional claims */
  claims?: Record<string, unknown>;
}

/**
 * Parsed expiration time in seconds
 */
function parseExpiresIn(expiresIn: string | number): number {
  if (typeof expiresIn === 'number') {
    return expiresIn;
  }

  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid expiresIn format: ${expiresIn}. Use format like '15m', '1h', '7d'`);
  }

  const value = parseInt(match[1]!, 10);
  const unit = match[2];

  switch (unit) {
    case 's':
      return value;
    case 'm':
      return value * 60;
    case 'h':
      return value * 60 * 60;
    case 'd':
      return value * 60 * 60 * 24;
    default:
      throw new Error(`Invalid time unit: ${unit}`);
  }
}

/**
 * Token Service
 *
 * Handles JWT token generation, verification, and management
 * with session integration and refresh token tracking.
 */
export class TokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessExpiresIn: string | number;
  private readonly refreshExpiresIn: string | number;
  private readonly issuer?: string;
  private readonly audience?: string;

  constructor(config: TokenServiceConfig) {
    this.accessSecret = config.accessTokenSecret;
    this.refreshSecret = config.refreshTokenSecret || config.accessTokenSecret;
    this.accessExpiresIn = config.accessTokenExpiresIn || '15m';
    this.refreshExpiresIn = config.refreshTokenExpiresIn || '7d';
    if (config.issuer) this.issuer = config.issuer;
    if (config.audience) this.audience = config.audience;
  }

  /**
   * Create TokenService from environment variables
   */
  static fromEnv(): TokenService {
    const accessSecret = process.env['JWT_SECRET'];
    if (!accessSecret) {
      throw new Error('JWT_SECRET environment variable is required');
    }

    const config: TokenServiceConfig = {
      accessTokenSecret: accessSecret,
      accessTokenExpiresIn: process.env['JWT_ACCESS_EXPIRES_IN'] || '15m',
      refreshTokenExpiresIn: process.env['JWT_REFRESH_EXPIRES_IN'] || '7d',
    };

    const refreshSecret = process.env['JWT_REFRESH_SECRET'];
    if (refreshSecret) config.refreshTokenSecret = refreshSecret;

    const issuer = process.env['JWT_ISSUER'];
    if (issuer) config.issuer = issuer;

    const audience = process.env['JWT_AUDIENCE'];
    if (audience) config.audience = audience;

    return new TokenService(config);
  }

  /**
   * Generate access token
   */
  generateAccessToken(input: GenerateTokenInput, options?: TokenOptions): string {
    const payload: AuthJwtPayload = {
      sub: input.userId,
      userType: input.userType,
      sessionId: input.sessionId,
      type: 'access',
      ...input.claims,
    };

    const expiresIn = options?.expiresIn ?? this.accessExpiresIn;
    const signOptions: SignOptions = {
      expiresIn: expiresIn as StringValue | number,
    };

    if (this.issuer || options?.issuer) {
      signOptions.issuer = options?.issuer || this.issuer;
    }

    if (this.audience || options?.audience) {
      signOptions.audience = options?.audience || this.audience;
    }

    return jwt.sign(payload, this.accessSecret, signOptions);
  }

  /**
   * Generate refresh token with tracking ID
   */
  generateRefreshToken(
    input: GenerateTokenInput,
    options?: TokenOptions,
  ): { token: string; tokenId: string; expiresAt: Date } {
    const tokenId = generateToken(16); // Unique ID for revocation tracking
    const refreshExpiresInValue = options?.expiresIn ?? this.refreshExpiresIn;
    const expiresInSeconds = parseExpiresIn(refreshExpiresInValue);
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    const payload: AuthJwtPayload = {
      sub: input.userId,
      userType: input.userType,
      sessionId: input.sessionId,
      refreshTokenId: tokenId,
      type: 'refresh',
      ...input.claims,
    };

    const signOptions: SignOptions = {
      expiresIn: refreshExpiresInValue as StringValue | number,
    };

    if (this.issuer || options?.issuer) {
      signOptions.issuer = options?.issuer || this.issuer;
    }

    if (this.audience || options?.audience) {
      signOptions.audience = options?.audience || this.audience;
    }

    const token = jwt.sign(payload, this.refreshSecret, signOptions);

    return { token, tokenId, expiresAt };
  }

  /**
   * Generate token pair (access + refresh) with metadata
   */
  generateTokenPair(input: GenerateTokenInput, options?: TokenOptions): TokenPairWithMeta {
    const accessExpiresInSeconds = parseExpiresIn(options?.expiresIn || this.accessExpiresIn);
    const accessTokenExpiresAt = new Date(Date.now() + accessExpiresInSeconds * 1000);

    const accessToken = this.generateAccessToken(input, options);
    const {
      token: refreshToken,
      tokenId,
      expiresAt: refreshTokenExpiresAt,
    } = this.generateRefreshToken(input, options);

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
      refreshTokenId: tokenId,
    };
  }

  /**
   * Verify access token
   */
  verifyAccessToken(token: string): AuthJwtPayload {
    const options: jwt.VerifyOptions = {};

    if (this.issuer) {
      options.issuer = this.issuer;
    }

    if (this.audience) {
      options.audience = this.audience;
    }

    const payload = jwt.verify(token, this.accessSecret, options) as AuthJwtPayload;

    if (payload.type !== 'access') {
      throw new Error('Invalid token type: expected access token');
    }

    return payload;
  }

  /**
   * Verify refresh token
   */
  verifyRefreshToken(token: string): AuthJwtPayload {
    const options: jwt.VerifyOptions = {};

    if (this.issuer) {
      options.issuer = this.issuer;
    }

    if (this.audience) {
      options.audience = this.audience;
    }

    const payload = jwt.verify(token, this.refreshSecret, options) as AuthJwtPayload;

    if (payload.type !== 'refresh') {
      throw new Error('Invalid token type: expected refresh token');
    }

    return payload;
  }

  /**
   * Decode token without verification (for debugging/logging)
   */
  decodeToken(token: string): AuthJwtPayload | null {
    return jwt.decode(token) as AuthJwtPayload | null;
  }

  /**
   * Extract bearer token from Authorization header
   */
  extractBearerToken(authHeader: string | undefined): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.slice(7);
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token: string): boolean {
    const decoded = this.decodeToken(token);
    if (!decoded?.exp) {
      return true;
    }
    return Date.now() >= decoded.exp * 1000;
  }

  /**
   * Get remaining time until token expires (in seconds)
   */
  getTimeToExpiry(token: string): number {
    const decoded = this.decodeToken(token);
    if (!decoded?.exp) {
      return 0;
    }
    const remaining = decoded.exp * 1000 - Date.now();
    return Math.max(0, Math.floor(remaining / 1000));
  }

  /**
   * Create a refresh token record for storage
   */
  createRefreshTokenRecord(
    input: GenerateTokenInput,
    tokenId: string,
    expiresAt: Date,
    deviceHash?: string,
  ): RefreshTokenRecord {
    const record: RefreshTokenRecord = {
      id: tokenId,
      userId: input.userId,
      userType: input.userType,
      sessionId: input.sessionId,
      isRevoked: false,
      expiresAt,
      createdAt: new Date(),
    };
    if (deviceHash) record.deviceHash = deviceHash;
    return record;
  }

  /**
   * Rotate refresh token (generate new pair, invalidate old)
   * Returns new tokens for the same session
   */
  rotateRefreshToken(
    currentRefreshToken: string,
    additionalClaims?: Record<string, unknown>,
  ): TokenPairWithMeta {
    const payload = this.verifyRefreshToken(currentRefreshToken);

    const input: GenerateTokenInput = {
      userId: payload.sub,
      userType: payload.userType,
      sessionId: payload.sessionId,
    };
    if (additionalClaims) input.claims = additionalClaims;

    return this.generateTokenPair(input);
  }
}

/**
 * Export factory function for convenience
 */
export function createTokenService(config: TokenServiceConfig): TokenService {
  return new TokenService(config);
}
