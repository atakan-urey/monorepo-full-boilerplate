import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * NestJS role-based authorization guard.
 *
 * Reads the `@Roles()` metadata from the handler or class. If no roles are
 * specified, access is allowed. Otherwise, checks `request.user.role` against
 * the required roles array.
 *
 * Must be used after AuthGuard to ensure `request.user` is populated.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const user = request['user'] as Record<string, unknown> | undefined;

    if (!user) {
      throw new ForbiddenException('No user context available');
    }

    const userRole = user['role'] as string | undefined;
    if (!userRole) {
      throw new ForbiddenException('User has no role assigned');
    }

    const hasRole = requiredRoles.includes(userRole);
    if (!hasRole) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
