/**
 * MFA Guard (NestJS)
 *
 * NestJS port of the Express createMFAGuard middleware.
 * Enforces MFA verification for routes decorated with @RequireMfa().
 *
 * Supports TOTP tokens and recovery codes. Uses Redis for grace period
 * caching so verification state is shared across multiple backend instances.
 *
 * @example
 * ```typescript
 * import { MfaGuard, RequireMfa } from '@boilerplate/shared-backend/nestjs';
 *
 * // Register guard globally or per-controller
 * @UseGuards(MfaGuard)
 * @Controller('settings')
 * export class SettingsController {
 *   @RequireMfa()
 *   @Patch('password')
 *   changePassword() { ... }
 * }
 * ```
 */

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  Inject,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_MFA_KEY } from '../decorators/mfa.decorator';
import { createLogger } from '../../logger';
import { RedisManager } from '../../config/redis.config';
import { REDIS_SERVICE_TOKEN } from '../../config/redis.service';
import type { IRedisService } from '../../config/redis.types';
import { TOTPService } from '../../auth/utils/totp.utils';

/**
 * MFA verification context attached to requests
 */
export interface MFAContext {
  verified: boolean;
  method?: 'totp' | 'recovery_code';
  verifiedAt?: Date;
}

/**
 * MFA store interface — implement this to provide MFA data access
 */
export interface IMFAStore {
  getTOTPSecret(userId: string): Promise<string | null>;
  getRecoveryCodes(userId: string): Promise<Array<{ hash: string; usedAt?: Date }>>;
  markRecoveryCodeUsed(userId: string, codeHash: string): Promise<void>;
  isMFAEnabled(userId: string): Promise<boolean>;
}

const logger = createLogger('nestjs-mfa-guard');

/**
 * MFA error codes (same as Express version)
 */
export const MFA_ERROR_CODES = {
  MFA_REQUIRED: 'MFA_REQUIRED',
  INVALID_MFA_TOKEN: 'INVALID_MFA_TOKEN',
  MFA_TOKEN_EXPIRED: 'MFA_TOKEN_EXPIRED',
  MFA_NOT_ENABLED: 'MFA_NOT_ENABLED',
} as const;

/**
 * Injection token for the MFA store implementation
 */
export const MFA_STORE_TOKEN = 'MFA_STORE';

/**
 * MFA Guard configuration
 */
export interface MfaGuardOptions {
  /** MFA token header name */
  headerName?: string;
  /** Allow recovery code as alternative */
  allowRecoveryCode?: boolean;
  /** Skip MFA if verified within N seconds (uses Redis) */
  gracePeriodSec?: number;
}

/**
 * Injection token for MFA Guard options
 */
export const MFA_GUARD_OPTIONS_TOKEN = 'MFA_GUARD_OPTIONS';

/**
 * Default MFA Guard options
 */
const DEFAULT_OPTIONS: Required<MfaGuardOptions> = {
  headerName: 'x-mfa-token',
  allowRecoveryCode: true,
  gracePeriodSec: 0,
};

/**
 * Grace period cache key (same scheme as Express version)
 */
function getGracePeriodKey(userId: string, sessionId: string): string {
  return `mfa:grace:${userId}:${sessionId}`;
}

@Injectable()
export class MfaGuard implements CanActivate {
  private readonly totpService: TOTPService;
  private readonly options: Required<MfaGuardOptions>;

  constructor(
    private readonly reflector: Reflector,
    @Inject(MFA_STORE_TOKEN) private readonly mfaStore: IMFAStore,
    @Optional()
    @Inject(MFA_GUARD_OPTIONS_TOKEN)
    options?: MfaGuardOptions,
    @Optional()
    @Inject(REDIS_SERVICE_TOKEN)
    private readonly redisService?: IRedisService,
  ) {
    this.totpService = new TOTPService();
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check for @RequireMfa() decorator metadata
    const requireMfa = this.reflector.getAllAndOverride<boolean | undefined>(REQUIRE_MFA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If route does not require MFA, allow access
    if (!requireMfa) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;

    // Check if auth user exists
    const authUser = (request['authUser'] ?? request['user']) as
      | { userId: string; sessionId: string }
      | undefined;

    if (!authUser) {
      throw new UnauthorizedException({
        code: MFA_ERROR_CODES.MFA_REQUIRED,
        message: 'Authentication required',
      });
    }

    const { userId, sessionId } = authUser;

    // Check if MFA is enabled for user
    const mfaEnabled = await this.mfaStore.isMFAEnabled(userId);
    if (!mfaEnabled) {
      // MFA not enabled - attach context and allow
      request['mfaContext'] = { verified: false } satisfies MFAContext;
      return true;
    }

    // Check grace period if configured
    if (
      this.options.gracePeriodSec > 0 &&
      (this.redisService?.isConnected() ?? RedisManager.isConnected())
    ) {
      const graceKey = getGracePeriodKey(userId, sessionId);
      const hasGrace = this.redisService
        ? await this.redisService.exists(graceKey)
        : await RedisManager.exists(graceKey);

      if (hasGrace) {
        request['mfaContext'] = { verified: true, method: 'totp' } satisfies MFAContext;
        return true;
      }
    }

    // Get MFA token from header
    const mfaToken = headers?.[this.options.headerName] as string | undefined;

    if (!mfaToken) {
      throw new ForbiddenException({
        code: MFA_ERROR_CODES.MFA_REQUIRED,
        message: 'MFA verification required',
      });
    }

    // Try TOTP verification first
    const totpSecret = await this.mfaStore.getTOTPSecret(userId);
    let verified = false;
    let method: 'totp' | 'recovery_code' = 'totp';

    if (totpSecret) {
      verified = this.totpService.verifyToken(totpSecret, mfaToken);
    }

    // If TOTP failed and recovery codes allowed, try recovery code
    if (!verified && this.options.allowRecoveryCode) {
      const verifyResult = await this.verifyRecoveryCode(userId, mfaToken);
      if (verifyResult) {
        verified = true;
        method = 'recovery_code';
      }
    }

    if (!verified) {
      logger.warn('MFA verification failed', { userId });
      throw new ForbiddenException({
        code: MFA_ERROR_CODES.INVALID_MFA_TOKEN,
        message: 'Invalid MFA token',
      });
    }

    // Set grace period if configured
    if (
      this.options.gracePeriodSec > 0 &&
      (this.redisService?.isConnected() ?? RedisManager.isConnected())
    ) {
      const graceKey = getGracePeriodKey(userId, sessionId);
      if (this.redisService) {
        await this.redisService.set(graceKey, '1', this.options.gracePeriodSec);
      } else {
        await RedisManager.set(graceKey, '1', this.options.gracePeriodSec);
      }
    }

    // Attach MFA context to request
    request['mfaContext'] = {
      verified: true,
      method,
      verifiedAt: new Date(),
    } satisfies MFAContext;

    logger.debug('MFA verification successful', { userId, method });
    return true;
  }

  /**
   * Verify a recovery code for the given user
   */
  private async verifyRecoveryCode(userId: string, inputCode: string): Promise<boolean> {
    const recoveryCodes = await this.mfaStore.getRecoveryCodes(userId);
    const unusedCodes = recoveryCodes.filter((c) => !c.usedAt);

    for (const code of unusedCodes) {
      if (this.totpService.verifyRecoveryCode(code.hash, inputCode)) {
        await this.mfaStore.markRecoveryCodeUsed(userId, code.hash);

        logger.info('Recovery code used for MFA', {
          userId,
          remainingCodes: unusedCodes.length - 1,
        });

        return true;
      }
    }

    return false;
  }
}
