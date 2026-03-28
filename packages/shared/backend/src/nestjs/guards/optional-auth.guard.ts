import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  Inject,
  Optional,
} from '@nestjs/common';
import { TokenService } from '../../auth/services/token.service';
import { timingSafeEqual } from '../../utils/encryption';
import { TOKEN_SERVICE_TOKEN } from './auth.guard';

/**
 * NestJS optional authentication guard.
 *
 * Works like AuthGuard but never throws. If a valid Bearer token is present,
 * decodes it and attaches the user to the request. If no token or an invalid
 * token is found, sets `request.user` to `null` and allows the request to proceed.
 *
 * Useful for endpoints that behave differently for authenticated vs anonymous users.
 */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  private cachedTokenService: TokenService | null = null;

  constructor(
    @Optional() @Inject(TOKEN_SERVICE_TOKEN) private readonly injectedTokenService?: TokenService,
  ) {}

  private getTokenService(): TokenService {
    if (this.injectedTokenService) {
      return this.injectedTokenService;
    }
    if (!this.cachedTokenService) {
      this.cachedTokenService = TokenService.fromEnv();
    }
    return this.cachedTokenService;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;

    // Default to null user
    request['user'] = null;

    if (!headers) {
      return true;
    }

    // Check for service-to-service key
    const serviceKey = headers['x-service-key'];
    if (serviceKey && typeof serviceKey === 'string') {
      const expectedKey = process.env['SERVICE_KEY'];
      if (expectedKey && timingSafeEqual(serviceKey, expectedKey)) {
        request['user'] = { isService: true, role: 'service' };
        return true;
      }
      // Invalid service key - continue as anonymous
      return true;
    }

    // Extract Bearer token
    const authHeader = headers['authorization'];
    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return true;
    }

    const token = authHeader.slice(7);
    if (!token) {
      return true;
    }

    // Attempt JWT verification
    try {
      const tokenService = this.getTokenService();
      const decoded = tokenService.verifyAccessToken(token);

      request['user'] = decoded;
    } catch {
      // Token invalid - continue as anonymous
      request['user'] = null;
    }

    return true;
  }
}
