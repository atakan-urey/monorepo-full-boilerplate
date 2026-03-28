/**
 * Auth Service Integration Tests
 *
 * Tests the AuthService register and login methods.
 * Auth service uses an in-memory user store, so no database mocking is needed.
 *
 * NOTE: These tests exercise the service directly rather than going through HTTP,
 * since NestJS E2E tests require the full module setup.
 */

// Set required env vars BEFORE importing modules that read them
process.env['NODE_ENV'] = 'test';
process.env['JWT_SECRET'] = 'test-jwt-secret-that-is-at-least-32-chars-long';
process.env['JWT_REFRESH_SECRET'] = 'test-refresh-secret-at-least-32-chars-long';

import { AuthService } from '../modules/auth/auth.service';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
  });

  afterEach(() => {
    authService.resetStore();
  });

  // ===========================================
  // register()
  // ===========================================

  describe('register', () => {
    it('should register a new user and return tokens', async () => {
      const result = await authService.register('john@example.com', 'SecurePass123!', 'John Doe');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.tokenType).toBe('Bearer');
      expect(result.user).toMatchObject({
        email: 'john@example.com',
        name: 'John Doe',
        role: 'user',
      });
      expect(result.user).toHaveProperty('id');
    });

    it('should reject registration with duplicate email', async () => {
      // First registration
      await authService.register('duplicate@example.com', 'SecurePass123!', 'First User');

      // Second registration with same email
      await expect(
        authService.register('duplicate@example.com', 'AnotherPass456!', 'Second User'),
      ).rejects.toThrow();
    });
  });

  // ===========================================
  // login()
  // ===========================================

  describe('login', () => {
    beforeEach(async () => {
      await authService.register('login-test@example.com', 'LoginPass123!', 'Login Tester');
    });

    it('should login with valid credentials and return tokens', async () => {
      const result = await authService.login('login-test@example.com', 'LoginPass123!');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.tokenType).toBe('Bearer');
      expect(result.user.email).toBe('login-test@example.com');
    });

    it('should reject login with wrong password', async () => {
      await expect(authService.login('login-test@example.com', 'WrongPassword!')).rejects.toThrow();
    });

    it('should reject login with non-existent email', async () => {
      await expect(authService.login('nobody@example.com', 'SomePass123!')).rejects.toThrow();
    });
  });
});
