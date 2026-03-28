/**
 * Auth Types - Shared across Backend, Frontend, and Mobile
 */

import type { User, UserRole } from './user';

/**
 * JWT Payload structure
 */
export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

/**
 * Refresh token payload
 */
export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
  iat: number;
  exp: number;
}

/**
 * OAuth Provider
 */
export type OAuthProvider = 'google' | 'apple' | 'facebook' | 'github';

/**
 * OAuth profile from provider
 */
export interface OAuthProfile {
  provider: OAuthProvider;
  providerId: string;
  email: string;
  name: string;
  avatar?: string;
  accessToken: string;
  refreshToken?: string;
}

/**
 * Device info for sessions
 */
export interface DeviceInfo {
  platform: 'web' | 'ios' | 'android';
  deviceId?: string;
  deviceName?: string;
  osVersion?: string;
  appVersion?: string;
  pushToken?: string;
}

/**
 * Extended device info for mobile apps
 * Used by shared-mobile device-info utility
 */
export interface MobileDeviceInfo {
  /** Persistent per physical device */
  deviceId: string;
  /** Unique per install, changes on reinstall */
  installationId: string;
  /** Mobile platform */
  platform: 'ios' | 'android';
  /** "Brand Model (OS version)" */
  deviceModel: string;
  /** Device manufacturer */
  manufacturer: string;
  /** OS version string */
  osVersion: string;
  /** Application version */
  appVersion: string;
  /** Application bundle identifier */
  bundleId: string;
}

/**
 * Login with OAuth request
 */
export interface OAuthLoginRequest {
  provider: OAuthProvider;
  token: string;
  deviceInfo?: DeviceInfo;
}

/**
 * Verify email request
 */
export interface VerifyEmailRequest {
  token: string;
}

/**
 * Forgot password request
 */
export interface ForgotPasswordRequest {
  email: string;
}

/**
 * Permission types
 */
export type Permission =
  | 'user:read'
  | 'user:write'
  | 'user:delete'
  | 'admin:access'
  | 'content:read'
  | 'content:write'
  | 'content:delete'
  | 'analytics:read'
  | 'settings:read'
  | 'settings:write';

/**
 * Role permissions mapping
 */
export interface RolePermissions {
  role: UserRole;
  permissions: Permission[];
}

/**
 * Auth context for frontend/mobile
 */
export interface AuthContextState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

/**
 * Auth context actions
 */
export interface AuthContextActions {
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
}

/**
 * Auth guard configuration for route protection
 */
export interface AuthGuardConfig {
  /** Path to redirect unauthenticated users */
  loginPath: string;
  /** Path to redirect authenticated users (from guest-only pages) */
  homePath: string;
  /** Query parameter name for return URL */
  returnUrlParam?: string;
}

/**
 * Password strength level labels (simple string union).
 * For detailed password strength analysis, see PasswordStrength in validation.ts.
 */
export type PasswordStrengthLevel = 'weak' | 'fair' | 'good' | 'strong';
