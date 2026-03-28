/**
 * Base OAuth Strategy
 *
 * Abstract base class for OAuth provider implementations.
 * Provides common functionality for OAuth 2.0 flows.
 */

import { createLogger } from '../../logger';
import type {
  IOAuthStrategy,
  OAuthProviderType,
  OAuthStrategyConfig,
  OAuthTokens,
  NormalizedOAuthProfile,
  OAuthAuthResult,
} from '../types/auth.types';

const logger = createLogger('oauth');

/**
 * OAuth Error class
 */
export class OAuthError extends Error {
  constructor(
    public readonly provider: OAuthProviderType,
    public readonly code: string,
    message: string,
    public readonly originalError?: Error,
  ) {
    super(message);
    this.name = 'OAuthError';
  }
}

/**
 * Base OAuth Strategy
 *
 * Abstract class that implements common OAuth 2.0 functionality.
 * Subclasses must implement provider-specific methods.
 */
export abstract class BaseOAuthStrategy implements IOAuthStrategy {
  abstract readonly provider: OAuthProviderType;

  protected readonly clientId: string;
  protected readonly clientSecret: string;
  protected readonly redirectUri: string;
  protected readonly scope: string[];

  constructor(config: OAuthStrategyConfig) {
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.redirectUri = config.redirectUri;
    this.scope = config.scope || this.getDefaultScopes();
  }

  /**
   * Get default scopes for this provider
   */
  protected abstract getDefaultScopes(): string[];

  /**
   * Get the authorization URL
   */
  abstract getAuthorizationUrl(state?: string, additionalParams?: Record<string, string>): string;

  /**
   * Exchange authorization code for tokens
   */
  abstract exchangeCode(code: string): Promise<OAuthTokens>;

  /**
   * Get user profile from provider
   */
  abstract getProfile(accessToken: string): Promise<NormalizedOAuthProfile>;

  /**
   * Optional: Refresh access token
   */
  refreshToken?(refreshToken: string): Promise<OAuthTokens>;

  /**
   * Full authentication flow: exchange code and get profile
   */
  async authenticate(code: string): Promise<OAuthAuthResult> {
    try {
      logger.debug('Starting OAuth authentication', { provider: this.provider });

      // Exchange code for tokens
      const tokens = await this.exchangeCode(code);

      // Get user profile
      const profile = await this.getProfile(tokens.accessToken);

      logger.info('OAuth authentication successful', {
        provider: this.provider,
        email: profile.email,
      });

      return { tokens, profile };
    } catch (error: any) {
      logger.error('OAuth authentication failed', {
        provider: this.provider,
        error: error.message,
      });

      if (error instanceof OAuthError) {
        throw error;
      }

      throw new OAuthError(
        this.provider,
        'AUTHENTICATION_FAILED',
        `OAuth authentication failed: ${error.message}`,
        error,
      );
    }
  }

  /**
   * Build URL with query parameters
   */
  protected buildUrl(baseUrl: string, params: Record<string, string>): string {
    const url = new URL(baseUrl);
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
    return url.toString();
  }

  /**
   * Make HTTP request to OAuth provider
   */
  protected async fetchFromProvider<T>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMessage = `HTTP ${response.status}`;

      try {
        const errorJson = JSON.parse(errorBody);
        errorMessage = errorJson.error_description || errorJson.error || errorMessage;
      } catch {
        errorMessage = errorBody || errorMessage;
      }

      throw new OAuthError(
        this.provider,
        'PROVIDER_ERROR',
        `OAuth provider error: ${errorMessage}`,
      );
    }

    return response.json() as Promise<T>;
  }

  /**
   * Validate required configuration
   */
  protected validateConfig(): void {
    if (!this.clientId) {
      throw new OAuthError(this.provider, 'CONFIG_ERROR', 'Client ID is required');
    }
    if (!this.clientSecret) {
      throw new OAuthError(this.provider, 'CONFIG_ERROR', 'Client secret is required');
    }
    if (!this.redirectUri) {
      throw new OAuthError(this.provider, 'CONFIG_ERROR', 'Redirect URI is required');
    }
  }
}
