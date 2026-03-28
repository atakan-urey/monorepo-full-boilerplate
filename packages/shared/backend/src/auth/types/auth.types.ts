/**
 * Auth Types - Backend Auth Infrastructure
 *
 * Generic types for session management, device fingerprinting,
 * rate limiting, MFA, and OAuth strategies.
 */

// ============================================================================
// User Type Identifier
// ============================================================================

/**
 * User type identifier - generic to support any user type
 */
export type UserType = 'administrator' | 'customer' | 'user' | string;

// ============================================================================
// Device Fingerprinting
// ============================================================================

/**
 * Platform identifier
 */
export type DevicePlatform = 'web' | 'ios' | 'android' | 'desktop' | 'unknown';

/**
 * Device type identifier
 */
export type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'unknown';

/**
 * Device fingerprint for session tracking
 */
export interface DeviceFingerprint {
  /** SHA256 hash of fingerprint components */
  hash: string;
  /** Client IP address */
  ip: string;
  /** User-Agent header */
  userAgent: string;
  /** Platform (web, ios, android, desktop) */
  platform: DevicePlatform;
  /** Browser name */
  browser?: string;
  /** Browser version */
  browserVersion?: string;
  /** Operating system */
  os?: string;
  /** OS version */
  osVersion?: string;
  /** Device type (mobile, tablet, desktop) */
  deviceType?: DeviceType;
  /** Screen resolution (from client header) */
  screenResolution?: string;
  /** Accept-Language header */
  language?: string;
  /** Timezone (from client header) */
  timezone?: string;
}

/**
 * Fingerprint comparison result
 */
export interface FingerprintComparison {
  /** Whether fingerprints match */
  match: boolean;
  /** List of changed fields */
  changes: string[];
}

// ============================================================================
// Session Management
// ============================================================================

/**
 * Permission rule for CASL (cached in session)
 */
export interface PermissionRule {
  action: string;
  subject: string;
  conditions?: Record<string, unknown>;
}

/**
 * Session creation input
 */
export interface CreateSessionInput {
  /** User ID (any format: UUID, ObjectId, etc.) */
  userId: string;
  /** User type (administrator, customer, user) */
  userType: UserType;
  /** Device fingerprint */
  device: DeviceFingerprint;
  /** Client IP address */
  ip: string;
  /** Session TTL in seconds (default: 7 days) */
  expiresIn?: number;
  /** CASL permission rules (for admin sessions) */
  abilities?: PermissionRule[];
  /** Custom metadata (plan, org, etc.) */
  metadata?: Record<string, unknown>;
  /** Linked refresh token ID */
  refreshTokenId?: string;
}

/**
 * Session data structure (stored in DB + Redis)
 */
export interface SessionData {
  /** Session ID (UUID) */
  id: string;
  /** User ID */
  userId: string;
  /** User type */
  userType: UserType;
  /** Device fingerprint */
  device: DeviceFingerprint;
  /** Client IP at creation */
  ip: string;
  /** CASL permission rules */
  abilities?: PermissionRule[];
  /** Custom metadata */
  metadata?: Record<string, unknown>;
  /** Linked refresh token ID */
  refreshTokenId?: string;
  /** Whether session is active */
  isActive: boolean;
  /** Last activity timestamp */
  lastActivityAt: Date;
  /** Expiration timestamp */
  expiresAt: Date;
  /** Creation timestamp */
  createdAt: Date;
  /** Revocation timestamp */
  revokedAt?: Date;
  /** Revocation reason */
  revokedReason?: string;
  /** User ID who revoked (for audit) */
  revokedBy?: string;
}

/**
 * Session list options
 */
export interface ListSessionsOptions {
  /** Filter by user type */
  userType?: UserType;
  /** Only active sessions */
  activeOnly?: boolean;
  /** Maximum results */
  limit?: number;
}

/**
 * Session revocation reasons
 */
export type RevokeReason =
  | 'logout'
  | 'password_change'
  | 'security'
  | 'admin_action'
  | 'expired'
  | 'concurrent_limit';

/**
 * Session revocation input
 */
export interface RevokeSessionInput {
  /** Session ID to revoke */
  sessionId: string;
  /** Revocation reason */
  reason?: RevokeReason;
  /** User ID who revoked (for audit) */
  revokedBy?: string;
}

/**
 * Session Manager Configuration
 */
export interface SessionManagerConfig {
  /** Max concurrent sessions per user (0 = unlimited) */
  maxConcurrentSessions: number;
  /** Session TTL in seconds (default: 7 days) */
  sessionTtl: number;
  /** Redis key prefix */
  keyPrefix: string;
  /** Enable device fingerprint validation */
  validateDevice: boolean;
  /** Alert on new device login */
  alertOnNewDevice: boolean;
}

/**
 * Session persistence adapter interface
 */
export interface ISessionPersistence {
  create(data: SessionData): Promise<SessionData>;
  findById(id: string): Promise<SessionData | null>;
  findByUserId(userId: string, options?: ListSessionsOptions): Promise<SessionData[]>;
  update(id: string, data: Partial<SessionData>): Promise<SessionData | null>;
  countActive(userId?: string): Promise<number>;
  deleteExpired(): Promise<number>;
}

/**
 * Session Manager Interface
 */
export interface ISessionManager {
  // Core CRUD
  create(input: CreateSessionInput): Promise<SessionData>;
  get(sessionId: string): Promise<SessionData | null>;
  getByUserId(userId: string, options?: ListSessionsOptions): Promise<SessionData[]>;
  update(sessionId: string, data: Partial<SessionData>): Promise<SessionData | null>;

  // Activity tracking
  touch(sessionId: string): Promise<void>;

  // Revocation
  revoke(input: RevokeSessionInput): Promise<boolean>;
  revokeAllForUser(
    userId: string,
    reason?: RevokeReason,
    exceptSessionId?: string,
  ): Promise<number>;
  revokeByDevice(userId: string, deviceHash: string): Promise<boolean>;

  // Validation
  validate(sessionId: string): Promise<SessionData | null>;
  isValidDevice(sessionId: string, currentDevice: DeviceFingerprint): Promise<boolean>;

  // Cleanup
  cleanupExpired(): Promise<number>;

  // Metrics
  getActiveCount(userId?: string): Promise<number>;
}

// ============================================================================
// Token Service
// ============================================================================

/**
 * Token generation options
 */
export interface TokenOptions {
  /** Expiration time ('7d', '15m', or seconds) */
  expiresIn?: string | number;
  /** Token audience */
  audience?: string;
  /** Token issuer */
  issuer?: string;
}

/**
 * Token pair with metadata
 */
export interface TokenPairWithMeta {
  /** Access token */
  accessToken: string;
  /** Refresh token */
  refreshToken: string;
  /** Access token expiration */
  accessTokenExpiresAt: Date;
  /** Refresh token expiration */
  refreshTokenExpiresAt: Date;
  /** Refresh token ID (for tracking/revocation) */
  refreshTokenId: string;
}

/**
 * Refresh token record (for revocation tracking)
 */
export interface RefreshTokenRecord {
  /** Token ID */
  id: string;
  /** User ID */
  userId: string;
  /** User type */
  userType: UserType;
  /** Linked session ID */
  sessionId?: string;
  /** Device hash */
  deviceHash?: string;
  /** Whether token is revoked */
  isRevoked: boolean;
  /** Expiration timestamp */
  expiresAt: Date;
  /** Creation timestamp */
  createdAt: Date;
  /** Last used timestamp (for rotation) */
  usedAt?: Date;
}

// ============================================================================
// Rate Limiting
// ============================================================================

/**
 * Rate limiter store type
 */
export type RateLimiterStore = 'redis';

/**
 * Rate limit strategy
 */
export type RateLimitStrategy = 'sliding-window' | 'fixed-window' | 'token-bucket';

/**
 * Rate limiter configuration
 */
export interface RateLimiterConfig {
  /** Window size in seconds */
  windowSec: number;
  /** Max requests per window */
  maxRequests: number;
  /** Store type (auto-detects Redis if available) */
  store?: RateLimiterStore;
  /** Key prefix for Redis */
  keyPrefix?: string;
  /** Strategy (default: sliding-window) */
  strategy?: RateLimitStrategy;
  /** Custom key extractor (default: IP-based) */
  keyExtractor?: (req: unknown) => string;
  /** Skip rate limiting for certain requests */
  skip?: (req: unknown) => boolean;
  /** Custom error message (deprecated, use messageKey for i18n) */
  message?: string;
  /** i18n message key for localized error message */
  messageKey?: string;
  /** Include rate limit headers in response */
  headers?: boolean;
  /** If true, allow requests when Redis is unavailable (fail-open). Default: false (fail-closed) */
  failOpen?: boolean;
}

/**
 * Rate limit presets
 */
export interface RateLimitPresets {
  /** Login: 5 requests per minute per IP */
  login: RateLimiterConfig;
  /** Register: 3 requests per minute per IP */
  register: RateLimiterConfig;
  /** Password reset: 3 requests per hour per email */
  passwordReset: RateLimiterConfig;
  /** OTP request: 5 requests per 5 minutes per user */
  otp: RateLimiterConfig;
  /** OTP verify: 5 attempts per 5 minutes per session */
  otpVerify: RateLimiterConfig;
  /** API general: 100 requests per minute per user */
  api: RateLimiterConfig;
  /** Sensitive operations: 10 requests per hour per user */
  sensitive: RateLimiterConfig;
}

/**
 * Rate limit result
 */
export interface RateLimitResult {
  /** Whether request is allowed */
  allowed: boolean;
  /** Remaining requests in window */
  remaining: number;
  /** Window reset time */
  resetAt: Date;
  /** Seconds until retry allowed */
  retryAfter?: number;
}

/**
 * Rate limiter service interface
 */
export interface IRateLimiterService {
  check(key: string, config: RateLimiterConfig): Promise<RateLimitResult>;
  consume(key: string, config: RateLimiterConfig): Promise<RateLimitResult>;
  reset(key: string): Promise<void>;
  block(key: string, durationSec: number): Promise<void>;
}

// ============================================================================
// Auth Middleware
// ============================================================================

/**
 * Authenticated user attached to request
 */
export interface AuthUser {
  /** User ID */
  userId: string;
  /** User type */
  userType: UserType;
  /** Session ID */
  sessionId: string;
  /** Token expiration */
  expiresAt?: Date;
}

/**
 * Auth middleware configuration
 */
export interface AuthMiddlewareConfig {
  /** Validate device fingerprint */
  validateDevice?: boolean;
  /** Load CASL abilities from session */
  loadAbilities?: boolean;
  /** Refresh session activity on each request */
  refreshActivity?: boolean;
  /** User types allowed */
  allowedUserTypes?: string[];
}

// ============================================================================
// MFA (Multi-Factor Authentication)
// ============================================================================

/**
 * TOTP Secret with metadata
 */
export interface TOTPSecret {
  /** Base32 encoded secret */
  secret: string;
  /** otpauth:// URI */
  uri: string;
  /** Data URL for QR code image */
  qrCodeDataUrl: string;
}

/**
 * TOTP configuration
 */
export interface TOTPConfig {
  /** Issuer name (app name) */
  issuer: string;
  /** Account name (usually email) */
  accountName: string;
  /** Hash algorithm */
  algorithm?: 'SHA1' | 'SHA256' | 'SHA512';
  /** Number of digits */
  digits?: 6 | 8;
  /** Period in seconds (default: 30) */
  period?: number;
}

/**
 * Recovery code
 */
export interface RecoveryCode {
  /** Plain text code (show once) */
  code: string;
  /** Stored hash */
  hash: string;
  /** When code was used */
  usedAt?: Date;
}

/**
 * MFA setup result
 */
export interface MFASetupResult {
  /** TOTP secret and QR code */
  totp: TOTPSecret;
  /** Recovery codes */
  recoveryCodes: RecoveryCode[];
}

/**
 * MFA operations requiring verification
 */
export type MFARequiredOperation =
  | 'password_change'
  | 'email_change'
  | 'phone_change'
  | 'payment'
  | 'new_device'
  | 'sensitive_data'
  | 'admin_action';

/**
 * MFA Guard configuration
 */
export interface MFAGuardConfig {
  /** Operations requiring MFA */
  requiredFor: MFARequiredOperation[];
  /** MFA token header name */
  headerName?: string;
  /** Allow recovery code as alternative */
  allowRecoveryCode?: boolean;
  /** Skip MFA if verified within N seconds */
  gracePeriodSec?: number;
}

/**
 * TOTP Service Interface
 */
export interface ITOTPService {
  generateSecret(config: TOTPConfig): Promise<TOTPSecret>;
  verifyToken(secret: string, token: string, window?: number): boolean;
  generateRecoveryCodes(count?: number): RecoveryCode[];
  verifyRecoveryCode(hash: string, inputCode: string): boolean;
  hashRecoveryCode(code: string): string;
}

// ============================================================================
// Verification Tokens
// ============================================================================

/**
 * Verification token types
 */
export type VerificationTokenType =
  | 'email_verification'
  | 'password_reset'
  | 'phone_verification'
  | 'email_change'
  | 'account_deletion';

/**
 * Verification token data
 */
export interface VerificationToken {
  /** Plain text token (send to user) */
  token: string;
  /** Stored hash */
  hash: string;
  /** Token type */
  type: VerificationTokenType;
  /** User ID */
  userId: string;
  /** Email (for email-related tokens) */
  email?: string;
  /** Phone (for phone-related tokens) */
  phone?: string;
  /** Expiration timestamp */
  expiresAt: Date;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Verification token options
 */
export interface VerificationTokenOptions {
  /** Expiration in seconds (default varies by type) */
  expiresIn?: number;
  /** Token length in bytes (default: 32) */
  tokenLength?: number;
}

/**
 * Verification service interface
 */
export interface IVerificationService {
  generateToken(
    type: VerificationTokenType,
    userId: string,
    options?: VerificationTokenOptions,
  ): VerificationToken;
  verifyToken(hash: string, inputToken: string): boolean;
  hashToken(token: string): string;
  isExpired(expiresAt: Date): boolean;
  generateOTP(length?: number): string;
  getDefaultExpiration(type: VerificationTokenType): number;
}

// ============================================================================
// OAuth Strategies
// ============================================================================

/**
 * OAuth provider type
 */
export type OAuthProviderType = 'google' | 'github' | 'apple' | 'facebook';

/**
 * OAuth tokens from provider
 */
export interface OAuthTokens {
  /** Access token */
  accessToken: string;
  /** Refresh token */
  refreshToken?: string;
  /** Expiration in seconds */
  expiresIn?: number;
  /** Token type (usually 'Bearer') */
  tokenType: string;
  /** Granted scopes */
  scope?: string;
  /** ID token (for OIDC providers) */
  idToken?: string;
}

/**
 * Normalized OAuth profile
 */
export interface NormalizedOAuthProfile {
  /** Provider name */
  provider: OAuthProviderType;
  /** Provider-specific user ID */
  providerId: string;
  /** Email address */
  email: string;
  /** Whether email is verified */
  emailVerified: boolean;
  /** Full name */
  name: string;
  /** First name */
  firstName?: string;
  /** Last name */
  lastName?: string;
  /** Avatar URL */
  avatar?: string;
  /** Locale */
  locale?: string;
  /** Original provider response */
  raw: Record<string, unknown>;
}

/**
 * OAuth strategy configuration
 */
export interface OAuthStrategyConfig {
  /** Client ID */
  clientId: string;
  /** Client secret */
  clientSecret: string;
  /** Redirect URI */
  redirectUri: string;
  /** Requested scopes */
  scope?: string[];
}

/**
 * OAuth authentication result
 */
export interface OAuthAuthResult {
  /** OAuth tokens */
  tokens: OAuthTokens;
  /** Normalized profile */
  profile: NormalizedOAuthProfile;
}

/**
 * OAuth Strategy Interface
 */
export interface IOAuthStrategy {
  readonly provider: OAuthProviderType;
  getAuthorizationUrl(state?: string, additionalParams?: Record<string, string>): string;
  exchangeCode(code: string): Promise<OAuthTokens>;
  getProfile(accessToken: string): Promise<NormalizedOAuthProfile>;
  authenticate(code: string): Promise<OAuthAuthResult>;
  refreshToken?(refreshToken: string): Promise<OAuthTokens>;
}
