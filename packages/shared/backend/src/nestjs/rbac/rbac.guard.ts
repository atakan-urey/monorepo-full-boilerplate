/**
 * RBAC Guard for NestJS
 *
 * CASL-based permission checking guard.
 * Reads the admin's CASL ability from the request (set by AdminAuthGuard)
 * and checks permissions based on decorator metadata.
 */

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AppAbility } from '../../rbac/casl/ability.types';
import {
  CHECK_PERMISSION_KEY,
  CHECK_ANY_PERMISSION_KEY,
  CHECK_ALL_PERMISSIONS_KEY,
  REQUIRE_SUPER_ADMIN_KEY,
  type PermissionMetadata,
} from './rbac.decorators';

/**
 * NestJS guard for CASL-based permission checking.
 *
 * Checks the following decorator metadata in order:
 * 1. @RequireSuperAdmin() - requires manage all
 * 2. @CheckAllPermissions() - requires all listed permissions
 * 3. @CheckAnyPermission() - requires at least one listed permission
 * 4. @CheckPermission() - requires a single permission
 *
 * If none of the above decorators are present, access is allowed.
 * Must be used after AdminAuthGuard to ensure `request.adminAbility` is set.
 *
 * @example
 * ```typescript
 * @UseGuards(AdminAuthGuard, RbacGuard)
 * @CheckPermission('read', 'User')
 * @Get()
 * listUsers() { ... }
 * ```
 */
@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const ability = request['adminAbility'] as AppAbility | undefined;

    // Check for @RequireSuperAdmin()
    const requireSuperAdmin = this.reflector.getAllAndOverride<boolean | undefined>(
      REQUIRE_SUPER_ADMIN_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requireSuperAdmin) {
      if (!ability) {
        throw new ForbiddenException('Access denied: No permissions loaded');
      }
      if (!ability.can('manage', 'all')) {
        throw new ForbiddenException('Access denied: SuperAdmin required');
      }
      return true;
    }

    // Check for @CheckAllPermissions()
    const allPermissions = this.reflector.getAllAndOverride<PermissionMetadata[] | undefined>(
      CHECK_ALL_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (allPermissions && allPermissions.length > 0) {
      if (!ability) {
        throw new ForbiddenException('Access denied: No permissions loaded');
      }
      const missing = allPermissions.filter((p) => !ability.can(p.action, p.subject));
      if (missing.length > 0) {
        const missingStr = missing.map((p) => `${p.action} ${p.subject}`).join(', ');
        throw new ForbiddenException(`Access denied: Missing permissions: ${missingStr}`);
      }
      return true;
    }

    // Check for @CheckAnyPermission()
    const anyPermissions = this.reflector.getAllAndOverride<PermissionMetadata[] | undefined>(
      CHECK_ANY_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (anyPermissions && anyPermissions.length > 0) {
      if (!ability) {
        throw new ForbiddenException('Access denied: No permissions loaded');
      }
      const hasAny = anyPermissions.some((p) => ability.can(p.action, p.subject));
      if (!hasAny) {
        const permList = anyPermissions.map((p) => `${p.action} ${p.subject}`).join(' or ');
        throw new ForbiddenException(`Access denied: Requires one of: ${permList}`);
      }
      return true;
    }

    // Check for @CheckPermission()
    const permission = this.reflector.getAllAndOverride<PermissionMetadata | undefined>(
      CHECK_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (permission) {
      if (!ability) {
        throw new ForbiddenException('Access denied: No permissions loaded');
      }
      if (!ability.can(permission.action, permission.subject)) {
        throw new ForbiddenException(
          `Access denied: Missing permission to ${permission.action} ${permission.subject}`,
        );
      }
      return true;
    }

    // No permission decorators found - allow access
    return true;
  }
}
