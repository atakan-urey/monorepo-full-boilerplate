/**
 * Google OAuth Strategy Tests
 */

import { GoogleOAuthStrategy, createGoogleOAuthStrategy } from '../strategies/google.strategy';
import { OAuthError } from '../strategies/base-oauth.strategy';
import type { GoogleOAuthConfig } from '../strategies/google.strategy';

describe('GoogleOAuthStrategy', () => {
  const testConfig: GoogleOAuthConfig = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    redirectUri: 'http://localhost:3000/auth/google/callback',
  };

  describe('constructor', () => {
    it('should create instance with valid config', () => {
      const strategy = new GoogleOAuthStrategy(testConfig);
      expect(strategy).toBeInstanceOf(GoogleOAuthStrategy);
      expect(strategy.provider).toBe('google');
    });

    it('should throw error for missing clientId', () => {
      expect(() => {
        new GoogleOAuthStrategy({
          ...testConfig,
          clientId: '',
        });
      }).toThrow();
    });

    it('should throw error for missing clientSecret', () => {
      expect(() => {
        new GoogleOAuthStrategy({
          ...testConfig,
          clientSecret: '',
        });
      }).toThrow();
    });

    it('should throw error for missing redirectUri', () => {
      expect(() => {
        new GoogleOAuthStrategy({
          ...testConfig,
          redirectUri: '',
        });
      }).toThrow();
    });

    it('should accept optional accessType', () => {
      const strategy = new GoogleOAuthStrategy({
        ...testConfig,
        accessType: 'online',
      });
      expect(strategy).toBeInstanceOf(GoogleOAuthStrategy);
    });

    it('should accept optional prompt', () => {
      const strategy = new GoogleOAuthStrategy({
        ...testConfig,
        prompt: 'consent',
      });
      expect(strategy).toBeInstanceOf(GoogleOAuthStrategy);
    });

    it('should accept optional hostedDomain', () => {
      const strategy = new GoogleOAuthStrategy({
        ...testConfig,
        hostedDomain: 'example.com',
      });
      expect(strategy).toBeInstanceOf(GoogleOAuthStrategy);
    });
  });

  describe('createGoogleOAuthStrategy factory', () => {
    it('should create GoogleOAuthStrategy instance', () => {
      const strategy = createGoogleOAuthStrategy(testConfig);
      expect(strategy).toBeInstanceOf(GoogleOAuthStrategy);
    });
  });

  describe('getAuthorizationUrl', () => {
    let strategy: GoogleOAuthStrategy;

    beforeEach(() => {
      strategy = new GoogleOAuthStrategy(testConfig);
    });

    it('should generate authorization URL', () => {
      const url = strategy.getAuthorizationUrl();

      expect(url).toContain('https://accounts.google.com/o/oauth2/v2/auth');
      expect(url).toContain('client_id=test-client-id');
      expect(url).toContain('redirect_uri=');
      expect(url).toContain('response_type=code');
    });

    it('should include default scopes', () => {
      const url = strategy.getAuthorizationUrl();

      expect(url).toContain('scope=');
      expect(url).toContain('openid');
      expect(url).toContain('email');
      expect(url).toContain('profile');
    });

    it('should include state parameter when provided', () => {
      const state = 'random-state-123';
      const url = strategy.getAuthorizationUrl(state);

      expect(url).toContain(`state=${state}`);
    });

    it('should include access_type parameter', () => {
      const url = strategy.getAuthorizationUrl();

      expect(url).toContain('access_type=offline');
    });

    it('should include custom access_type', () => {
      const onlineStrategy = new GoogleOAuthStrategy({
        ...testConfig,
        accessType: 'online',
      });
      const url = onlineStrategy.getAuthorizationUrl();

      expect(url).toContain('access_type=online');
    });

    it('should include prompt when configured', () => {
      const promptStrategy = new GoogleOAuthStrategy({
        ...testConfig,
        prompt: 'consent',
      });
      const url = promptStrategy.getAuthorizationUrl();

      expect(url).toContain('prompt=consent');
    });

    it('should include hd (hosted domain) when configured', () => {
      const hdStrategy = new GoogleOAuthStrategy({
        ...testConfig,
        hostedDomain: 'example.com',
      });
      const url = hdStrategy.getAuthorizationUrl();

      expect(url).toContain('hd=example.com');
    });

    it('should include additional parameters', () => {
      const url = strategy.getAuthorizationUrl(undefined, {
        login_hint: 'user@example.com',
      });

      // @ is encoded as %40
      expect(url).toContain('login_hint=user%40example.com');
    });

    it('should URL encode parameters correctly', () => {
      const url = strategy.getAuthorizationUrl('state with spaces');

      // URLSearchParams uses + for spaces by default
      expect(url).toContain('state=state+with+spaces');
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

    it('should create strategy from environment variables', () => {
      process.env['GOOGLE_CLIENT_ID'] = 'env-client-id';
      process.env['GOOGLE_CLIENT_SECRET'] = 'env-client-secret';
      process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost/callback';

      const strategy = GoogleOAuthStrategy.fromEnv();

      expect(strategy).toBeInstanceOf(GoogleOAuthStrategy);
    });

    it('should use redirectUri parameter over env', () => {
      process.env['GOOGLE_CLIENT_ID'] = 'env-client-id';
      process.env['GOOGLE_CLIENT_SECRET'] = 'env-client-secret';
      process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost/callback';

      const strategy = GoogleOAuthStrategy.fromEnv('http://custom/callback');
      const url = strategy.getAuthorizationUrl();

      expect(url).toContain(encodeURIComponent('http://custom/callback'));
    });

    it('should throw error when GOOGLE_CLIENT_ID missing', () => {
      process.env['GOOGLE_CLIENT_SECRET'] = 'secret';
      process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost/callback';
      delete process.env['GOOGLE_CLIENT_ID'];

      expect(() => GoogleOAuthStrategy.fromEnv()).toThrow(OAuthError);
    });

    it('should throw error when GOOGLE_CLIENT_SECRET missing', () => {
      process.env['GOOGLE_CLIENT_ID'] = 'client-id';
      process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost/callback';
      delete process.env['GOOGLE_CLIENT_SECRET'];

      expect(() => GoogleOAuthStrategy.fromEnv()).toThrow(OAuthError);
    });

    it('should throw error when redirect URI missing', () => {
      process.env['GOOGLE_CLIENT_ID'] = 'client-id';
      process.env['GOOGLE_CLIENT_SECRET'] = 'secret';
      delete process.env['GOOGLE_REDIRECT_URI'];

      expect(() => GoogleOAuthStrategy.fromEnv()).toThrow(OAuthError);
    });

    it('should use GOOGLE_ACCESS_TYPE from env', () => {
      process.env['GOOGLE_CLIENT_ID'] = 'client-id';
      process.env['GOOGLE_CLIENT_SECRET'] = 'secret';
      process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost/callback';
      process.env['GOOGLE_ACCESS_TYPE'] = 'online';

      const strategy = GoogleOAuthStrategy.fromEnv();
      const url = strategy.getAuthorizationUrl();

      expect(url).toContain('access_type=online');
    });

    it('should use GOOGLE_HOSTED_DOMAIN from env', () => {
      process.env['GOOGLE_CLIENT_ID'] = 'client-id';
      process.env['GOOGLE_CLIENT_SECRET'] = 'secret';
      process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost/callback';
      process.env['GOOGLE_HOSTED_DOMAIN'] = 'company.com';

      const strategy = GoogleOAuthStrategy.fromEnv();
      const url = strategy.getAuthorizationUrl();

      expect(url).toContain('hd=company.com');
    });
  });

  describe('exchangeCode', () => {
    let strategy: GoogleOAuthStrategy;

    beforeEach(() => {
      strategy = new GoogleOAuthStrategy(testConfig);
    });

    it('should make POST request to token endpoint', async () => {
      // Mock fetch
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            access_token: 'mock-access-token',
            token_type: 'Bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-token',
            scope: 'openid email profile',
          }),
      });
      global.fetch = mockFetch;

      const tokens = await strategy.exchangeCode('auth-code-123');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://oauth2.googleapis.com/token',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/x-www-form-urlencoded',
          }),
        }),
      );

      expect(tokens.accessToken).toBe('mock-access-token');
      expect(tokens.tokenType).toBe('Bearer');
      expect(tokens.refreshToken).toBe('mock-refresh-token');
      expect(tokens.expiresIn).toBe(3600);
    });

    it('should throw error on failure', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: () => Promise.resolve('{"error":"invalid_grant"}'),
        json: () =>
          Promise.resolve({
            error: 'invalid_grant',
            error_description: 'Code expired',
          }),
      });
      global.fetch = mockFetch;

      await expect(strategy.exchangeCode('invalid-code')).rejects.toThrow();
    });
  });

  describe('getProfile', () => {
    let strategy: GoogleOAuthStrategy;

    beforeEach(() => {
      strategy = new GoogleOAuthStrategy(testConfig);
    });

    it('should fetch and normalize user profile', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            sub: '123456789',
            email: 'user@example.com',
            email_verified: true,
            name: 'John Doe',
            given_name: 'John',
            family_name: 'Doe',
            picture: 'https://example.com/photo.jpg',
            locale: 'en-US',
          }),
      });
      global.fetch = mockFetch;

      const profile = await strategy.getProfile('access-token');

      expect(profile.provider).toBe('google');
      expect(profile.providerId).toBe('123456789');
      expect(profile.email).toBe('user@example.com');
      expect(profile.emailVerified).toBe(true);
      expect(profile.name).toBe('John Doe');
      expect(profile.firstName).toBe('John');
      expect(profile.lastName).toBe('Doe');
      expect(profile.avatar).toBe('https://example.com/photo.jpg');
      expect(profile.locale).toBe('en-US');
      expect(profile.raw).toBeDefined();
    });

    it('should make request with Bearer token', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            sub: '123',
            email: 'test@example.com',
            email_verified: true,
            name: 'Test User',
          }),
      });
      global.fetch = mockFetch;

      await strategy.getProfile('my-access-token');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer my-access-token',
          }),
        }),
      );
    });

    it('should throw error on API failure', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: () => Promise.resolve('{"error":"invalid_token"}'),
        json: () => Promise.resolve({ error: 'invalid_token' }),
      });
      global.fetch = mockFetch;

      await expect(strategy.getProfile('invalid-token')).rejects.toThrow();
    });

    it('should enforce hosted domain restriction', async () => {
      const hdStrategy = new GoogleOAuthStrategy({
        ...testConfig,
        hostedDomain: 'company.com',
      });

      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            sub: '123',
            email: 'user@other-domain.com',
            email_verified: true,
            name: 'Test User',
          }),
      });
      global.fetch = mockFetch;

      await expect(hdStrategy.getProfile('access-token')).rejects.toThrow(OAuthError);
    });

    it('should allow matching hosted domain', async () => {
      const hdStrategy = new GoogleOAuthStrategy({
        ...testConfig,
        hostedDomain: 'company.com',
      });

      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            sub: '123',
            email: 'user@company.com',
            email_verified: true,
            name: 'Test User',
          }),
      });
      global.fetch = mockFetch;

      const profile = await hdStrategy.getProfile('access-token');
      expect(profile.email).toBe('user@company.com');
    });
  });

  describe('refreshToken', () => {
    let strategy: GoogleOAuthStrategy;

    beforeEach(() => {
      strategy = new GoogleOAuthStrategy(testConfig);
    });

    it('should refresh access token', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            access_token: 'new-access-token',
            token_type: 'Bearer',
            expires_in: 3600,
          }),
      });
      global.fetch = mockFetch;

      const tokens = await strategy.refreshToken('refresh-token-123');

      expect(tokens.accessToken).toBe('new-access-token');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://oauth2.googleapis.com/token',
        expect.objectContaining({
          method: 'POST',
        }),
      );
    });

    it('should throw error on refresh failure', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: () => Promise.resolve('{"error":"invalid_grant"}'),
        json: () =>
          Promise.resolve({
            error: 'invalid_grant',
            error_description: 'Token revoked',
          }),
      });
      global.fetch = mockFetch;

      await expect(strategy.refreshToken('revoked-token')).rejects.toThrow();
    });
  });

  describe('revokeToken', () => {
    let strategy: GoogleOAuthStrategy;

    beforeEach(() => {
      strategy = new GoogleOAuthStrategy(testConfig);
    });

    it('should revoke token', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });
      global.fetch = mockFetch;

      await strategy.revokeToken('token-to-revoke');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://oauth2.googleapis.com/revoke?token='),
        expect.objectContaining({
          method: 'POST',
        }),
      );
    });

    it('should URL encode token in revoke request', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });
      global.fetch = mockFetch;

      const tokenWithSpecialChars = 'token+with/special=chars';
      await strategy.revokeToken(tokenWithSpecialChars);

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining(encodeURIComponent(tokenWithSpecialChars)),
        expect.anything(),
      );
    });
  });
});

describe('OAuthError', () => {
  it('should create error with provider and code', () => {
    const error = new OAuthError('google', 'INVALID_TOKEN', 'Token is invalid');

    expect(error.provider).toBe('google');
    expect(error.code).toBe('INVALID_TOKEN');
    expect(error.message).toBe('Token is invalid');
    expect(error.name).toBe('OAuthError');
  });

  it('should be instanceof Error', () => {
    const error = new OAuthError('google', 'TEST', 'Test error');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(OAuthError);
  });
});
