/**
 * Auth Module
 *
 * Comprehensive authentication infrastructure for the boilerplate.
 * Provides session management, JWT tokens, device fingerprinting,
 * MFA, rate limiting, and OAuth strategies.
 *
 * @example Basic Auth Setup
 * ```typescript
 * import {
 *   SessionManager,
 *   createTypeORMSessionAdapter,
 *   TokenService,
 *   getDeviceFingerprint,
 *   getClientIP,
 * } from '@boilerplate/shared-backend/auth';
 *
 * // Initialize session manager (once at app startup)
 * const sessionAdapter = createTypeORMSessionAdapter(dataSource);
 * SessionManager.initialize(sessionAdapter, {
 *   maxConcurrentSessions: 5,
 *   validateDevice: true,
 * });
 *
 * // Create token service
 * const tokenService = TokenService.fromEnv();
 * ```
 */

// Types - exclude conflicting names (AuthUser, PermissionRule exported from other modules)
export type {
  UserType,
  DevicePlatform,
  DeviceType,
  DeviceFingerprint,
  FingerprintComparison,
  CreateSessionInput,
  SessionData,
  ListSessionsOptions,
  RevokeReason,
  RevokeSessionInput,
  SessionManagerConfig,
  ISessionPersistence,
  ISessionManager,
  TokenOptions,
  TokenPairWithMeta,
  RefreshTokenRecord,
  RateLimiterStore,
  RateLimitStrategy,
  RateLimiterConfig,
  RateLimitPresets,
  RateLimitResult,
  IRateLimiterService,
  AuthMiddlewareConfig,
  TOTPSecret,
  TOTPConfig,
  RecoveryCode,
  MFASetupResult,
  MFARequiredOperation,
  MFAGuardConfig,
  VerificationTokenType,
  VerificationToken,
  VerificationTokenOptions,
  IVerificationService,
  OAuthProviderType,
  OAuthTokens,
  NormalizedOAuthProfile,
  OAuthStrategyConfig,
  OAuthAuthResult,
  IOAuthStrategy,
  ITOTPService,
} from './types/auth.types';

// Entities
export { Session } from './entities/session.entity';
export { SessionSchema, SessionModel } from './entities/session.schema';
export type { ISession, SessionDocument } from './entities/session.schema';

// Services
export {
  TokenService,
  createTokenService,
  type AuthJwtPayload,
  type TokenServiceConfig,
  type GenerateTokenInput,
} from './services/token.service';

export { SessionManager, createSessionManager } from './services/session.manager';

export {
  TypeORMSessionAdapter,
  createTypeORMSessionAdapter,
  type TypeORMSessionAdapterConfig,
} from './services/session-typeorm.adapter';

export {
  MongooseSessionAdapter,
  createMongooseSessionAdapter,
  type MongooseSessionAdapterConfig,
} from './services/session-mongoose.adapter';

// Utils - getClientIP excluded (exported from utils module)
export {
  getDeviceFingerprint,
  getClientIP as getClientIPFromRequest,
  compareFingerprints,
  generateDeviceId,
  sanitizeUserAgent,
  isBot,
  isSuspiciousFingerprint,
} from './utils/device-fingerprint';

export { TOTPService, getTOTPService, createTOTPService } from './utils/totp.utils';

export {
  VerificationService,
  getVerificationService,
  createVerificationService,
  generateEmailVerificationToken,
  generatePasswordResetToken,
  generatePhoneVerificationOTP,
  verifyToken,
  isTokenExpired,
} from './utils/verification.utils';

// OAuth Strategies
export { BaseOAuthStrategy, OAuthError } from './strategies/base-oauth.strategy';

export {
  GoogleOAuthStrategy,
  createGoogleOAuthStrategy,
  type GoogleOAuthConfig,
} from './strategies/google.strategy';
