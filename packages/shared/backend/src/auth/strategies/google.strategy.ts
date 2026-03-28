/**
 * Google OAuth Strategy
 *
 * Implements OAuth 2.0 authentication with Google.
 * Supports OpenID Connect for profile information.
 */

import { BaseOAuthStrategy, OAuthError } from './base-oauth.strategy';
import type {
  OAuthProviderType,
  OAuthStrategyConfig,
  OAuthTokens,
  NormalizedOAuthProfile,
} from '../types/auth.types';

/**
 * Google OAuth endpoints
 */
const GOOGLE_ENDPOINTS = {
  authorization: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  userinfo: 'https://www.googleapis.com/oauth2/v3/userinfo',
  revoke: 'https://oauth2.googleapis.com/revoke',
} as const;

/**
 * Google token response
 */
interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope: string;
  id_token?: string;
}

/**
 * Google user info response
 */
interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  locale?: string;
}

/**
 * Google OAuth Strategy Configuration
 */
export interface GoogleOAuthConfig extends OAuthStrategyConfig {
  /** Access type: 'online' or 'offline' (for refresh tokens) */
  accessType?: 'online' | 'offline';
  /** Whether to force consent prompt */
  prompt?: 'none' | 'consent' | 'select_account';
  /** Hosted domain restriction (for Google Workspace) */
  hostedDomain?: string;
}

/**
 * Google OAuth Strategy
 */
export class GoogleOAuthStrategy extends BaseOAuthStrategy {
  readonly provider: OAuthProviderType = 'google';

  private readonly accessType: 'online' | 'offline';
  private readonly prompt?: string;
  private readonly hostedDomain?: string;

  constructor(config: GoogleOAuthConfig) {
    super(config);
    this.accessType = config.accessType || 'offline';
    if (config.prompt) this.prompt = config.prompt;
    if (config.hostedDomain) this.hostedDomain = config.hostedDomain;
    this.validateConfig();
  }

  /**
   * Create GoogleOAuthStrategy from environment variables
   */
  static fromEnv(redirectUri?: string): GoogleOAuthStrategy {
    const clientId = process.env['GOOGLE_CLIENT_ID'];
    const clientSecret = process.env['GOOGLE_CLIENT_SECRET'];
    const redirect = redirectUri || process.env['GOOGLE_REDIRECT_URI'];

    if (!clientId || !clientSecret || !redirect) {
      throw new OAuthError(
        'google',
        'CONFIG_ERROR',
        'Missing required Google OAuth environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI',
      );
    }

    const config: GoogleOAuthConfig = {
      clientId,
      clientSecret,
      redirectUri: redirect,
      accessType: (process.env['GOOGLE_ACCESS_TYPE'] as 'online' | 'offline') || 'offline',
    };

    const hostedDomain = process.env['GOOGLE_HOSTED_DOMAIN'];
    if (hostedDomain) config.hostedDomain = hostedDomain;

    return new GoogleOAuthStrategy(config);
  }

  /**
   * Get default Google OAuth scopes
   */
  protected getDefaultScopes(): string[] {
    return ['openid', 'email', 'profile'];
  }

  /**
   * Get Google OAuth authorization URL
   *
   * @param state Optional state parameter for CSRF protection
   * @param additionalParams Additional URL parameters
   */
  getAuthorizationUrl(state?: string, additionalParams?: Record<string, string>): string {
    const params: Record<string, string> = {
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: this.scope.join(' '),
      access_type: this.accessType,
    };

    if (state) {
      params['state'] = state;
    }

    if (this.prompt) {
      params['prompt'] = this.prompt;
    }

    if (this.hostedDomain) {
      params['hd'] = this.hostedDomain;
    }

    // Include additional parameters
    if (additionalParams) {
      Object.assign(params, additionalParams);
    }

    return this.buildUrl(GOOGLE_ENDPOINTS.authorization, params);
  }

  /**
   * Exchange authorization code for tokens
   *
   * @param code Authorization code from Google
   */
  async exchangeCode(code: string): Promise<OAuthTokens> {
    const response = await this.fetchFromProvider<GoogleTokenResponse>(GOOGLE_ENDPOINTS.token, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: this.redirectUri,
      }).toString(),
    });

    const tokens: OAuthTokens = {
      accessToken: response.access_token,
      tokenType: response.token_type,
    };

    if (response.refresh_token) tokens.refreshToken = response.refresh_token;
    if (response.expires_in) tokens.expiresIn = response.expires_in;
    if (response.scope) tokens.scope = response.scope;
    if (response.id_token) tokens.idToken = response.id_token;

    return tokens;
  }

  /**
   * Get user profile from Google
   *
   * @param accessToken Google access token
   */
  async getProfile(accessToken: string): Promise<NormalizedOAuthProfile> {
    const userInfo = await this.fetchFromProvider<GoogleUserInfo>(GOOGLE_ENDPOINTS.userinfo, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    // Check hosted domain if configured
    if (this.hostedDomain && userInfo.email) {
      const emailDomain = userInfo.email.split('@')[1];
      if (emailDomain !== this.hostedDomain) {
        throw new OAuthError(
          'google',
          'DOMAIN_MISMATCH',
          `Email domain '${emailDomain}' does not match required domain '${this.hostedDomain}'`,
        );
      }
    }

    return this.normalizeProfile(userInfo);
  }

  /**
   * Refresh access token
   *
   * @param refreshTokenValue Google refresh token
   */
  override async refreshToken(refreshTokenValue: string): Promise<OAuthTokens> {
    const response = await this.fetchFromProvider<GoogleTokenResponse>(GOOGLE_ENDPOINTS.token, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: refreshTokenValue,
        grant_type: 'refresh_token',
      }).toString(),
    });

    const tokens: OAuthTokens = {
      accessToken: response.access_token,
      tokenType: response.token_type,
    };

    if (response.refresh_token) tokens.refreshToken = response.refresh_token;
    if (response.expires_in) tokens.expiresIn = response.expires_in;
    if (response.scope) tokens.scope = response.scope;
    if (response.id_token) tokens.idToken = response.id_token;

    return tokens;
  }

  /**
   * Revoke a token (access or refresh)
   *
   * @param token Token to revoke
   */
  async revokeToken(token: string): Promise<void> {
    await this.fetchFromProvider(`${GOOGLE_ENDPOINTS.revoke}?token=${encodeURIComponent(token)}`, {
      method: 'POST',
    });
  }

  /**
   * Normalize Google user info to standard profile format
   */
  private normalizeProfile(userInfo: GoogleUserInfo): NormalizedOAuthProfile {
    const profile: NormalizedOAuthProfile = {
      provider: 'google',
      providerId: userInfo.sub,
      email: userInfo.email,
      emailVerified: userInfo.email_verified,
      name: userInfo.name,
      raw: userInfo as unknown as Record<string, unknown>,
    };

    if (userInfo.given_name) profile.firstName = userInfo.given_name;
    if (userInfo.family_name) profile.lastName = userInfo.family_name;
    if (userInfo.picture) profile.avatar = userInfo.picture;
    if (userInfo.locale) profile.locale = userInfo.locale;

    return profile;
  }
}

/**
 * Factory function
 */
export function createGoogleOAuthStrategy(config: GoogleOAuthConfig): GoogleOAuthStrategy {
  return new GoogleOAuthStrategy(config);
}
