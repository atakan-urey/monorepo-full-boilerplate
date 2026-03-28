import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  UnauthorizedException,
  Inject,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { TokenService } from '../../auth/services/token.service';
import { timingSafeEqual } from '../../utils/encryption';

/**
 * Injection token for TokenService.
 * Register this in your module providers to enable DI-based token verification
 * (useful for testing). If not registered, falls back to TokenService.fromEnv().
 */
export const TOKEN_SERVICE_TOKEN = 'TOKEN_SERVICE';

/**
 * NestJS authentication guard.
 *
 * Checks for @Public() metadata first. If the route is public, allows access.
 * Otherwise, extracts a Bearer token from the Authorization header or checks
 * for an x-service-key header for internal service-to-service communication.
 *
 * JWT verification uses TokenService from the auth module (same package).
 *
 * On success, attaches the decoded user payload to `request.user`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private cachedTokenService: TokenService | null = null;

  constructor(
    private readonly reflector: Reflector,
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
    // Check for @Public() decorator
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;

    if (!headers) {
      throw new UnauthorizedException('Missing headers');
    }

    // Check for service-to-service key
    const serviceKey = headers['x-service-key'];
    if (serviceKey && typeof serviceKey === 'string') {
      const expectedKey = process.env['SERVICE_KEY'];
      if (expectedKey && timingSafeEqual(serviceKey, expectedKey)) {
        request['user'] = { isService: true, role: 'service' };
        return true;
      }
      throw new UnauthorizedException('Invalid service key');
    }

    // Extract Bearer token
    const authHeader = headers['authorization'];
    if (!authHeader || typeof authHeader !== 'string') {
      throw new UnauthorizedException('Missing authorization header');
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Invalid authorization format');
    }

    const token = authHeader.slice(7);
    if (!token) {
      throw new UnauthorizedException('Missing token');
    }

    // Verify JWT
    try {
      const tokenService = this.getTokenService();
      const decoded = tokenService.verifyAccessToken(token);

      request['user'] = decoded;
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
