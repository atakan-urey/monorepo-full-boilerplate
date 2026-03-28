import { Injectable } from '@nestjs/common';
import {
  ApiError,
  generateTokenPair,
  hashPassword,
  comparePassword,
} from '@boilerplate/shared-backend';

/**
 * In-memory user representation for demonstration.
 * TODO: Replace with your User entity imported from @boilerplate/types
 */
interface StubUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
}

/**
 * WARNING: IN-MEMORY STUB -- MULTI-NODE UNSAFE
 * This is a development stub. Replace with database-backed auth before production.
 * In-memory state is FORBIDDEN per multi-node architecture rules.
 * @see .claude/rules/multi-node.md
 *
 * Minimal authentication service for the boilerplate.
 * Uses an in-memory user store for demonstration purposes.
 *
 * TODO: Replace the stub user store with your User entity + repository.
 * TODO: Add email verification flow after registration.
 * TODO: Add refresh token endpoint.
 */
@Injectable()
export class AuthService {
  /**
   * In-memory user store for demonstration.
   * TODO: Replace with injected UserRepository.
   */
  private users: StubUser[] = [];
  private nextId = 1;

  /** @internal test-only */
  resetStore(): void {
    this.users = [];
    this.nextId = 1;
  }

  /**
   * Login with email and password.
   *
   * TODO: Replace in-memory lookup with DB query:
   *   const user = await userRepository.findOne({ where: { email } });
   */
  async login(email: string, password: string) {
    const user = this.users.find((u) => u.email === email);

    if (!user) {
      throw ApiError.unauthorizedWithCode('invalidCredentials');
    }

    const isValid = await comparePassword(password, user.passwordHash);

    if (!isValid) {
      throw ApiError.unauthorizedWithCode('invalidCredentials');
    }

    const tokens = generateTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenType: 'Bearer' as const,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  /**
   * Register a new user.
   *
   * TODO: Replace in-memory store with DB operations:
   *   const existing = await userRepository.findOne({ where: { email } });
   *   const user = await userRepository.save({ email, name, passwordHash });
   * TODO: Send verification email after registration.
   */
  async register(email: string, password: string, name: string) {
    const existing = this.users.find((u) => u.email === email);

    if (existing) {
      throw ApiError.conflict('User with this email already exists');
    }

    const passwordHash = await hashPassword(password);
    const id = String(this.nextId++);
    const user: StubUser = { id, email, name, passwordHash, role: 'user' };
    this.users.push(user);

    const tokens = generateTokenPair({ userId: id, email, role: 'user' });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenType: 'Bearer' as const,
      user: { id, email, name, role: 'user' },
    };
  }
}
