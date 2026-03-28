/**
 * RBAC Decorators for NestJS
 *
 * Custom decorators for CASL-based permission checking.
 */

import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { PermissionAction, PermissionSubject } from '../../rbac/casl/ability.types';

/**
 * Metadata key for single permission check
 */
export const CHECK_PERMISSION_KEY = 'checkPermission';

/**
 * Metadata key for multiple permission check (any)
 */
export const CHECK_ANY_PERMISSION_KEY = 'checkAnyPermission';

/**
 * Metadata key for multiple permission check (all)
 */
export const CHECK_ALL_PERMISSIONS_KEY = 'checkAllPermissions';

/**
 * Metadata key for super admin check
 */
export const REQUIRE_SUPER_ADMIN_KEY = 'requireSuperAdmin';

/**
 * Permission metadata shape
 */
export interface PermissionMetadata {
  action: PermissionAction;
  subject: PermissionSubject;
}

/**
 * Require a single CASL permission on a route.
 *
 * @example
 * ```typescript
 * @CheckPermission('read', 'User')
 * @Get()
 * listUsers() { ... }
 * ```
 */
export const CheckPermission = (action: PermissionAction, subject: PermissionSubject) =>
  SetMetadata(CHECK_PERMISSION_KEY, { action, subject } satisfies PermissionMetadata);

/**
 * Require any of the specified CASL permissions.
 *
 * @example
 * ```typescript
 * @CheckAnyPermission([['read', 'Report'], ['manage', 'Report']])
 * @Get('reports')
 * listReports() { ... }
 * ```
 */
export const CheckAnyPermission = (permissions: Array<[PermissionAction, PermissionSubject]>) =>
  SetMetadata(
    CHECK_ANY_PERMISSION_KEY,
    permissions.map(([action, subject]) => ({ action, subject }) satisfies PermissionMetadata),
  );

/**
 * Require all of the specified CASL permissions.
 *
 * @example
 * ```typescript
 * @CheckAllPermissions([['delete', 'User'], ['read', 'AuditLog']])
 * @Delete(':id')
 * deleteUser() { ... }
 * ```
 */
export const CheckAllPermissions = (permissions: Array<[PermissionAction, PermissionSubject]>) =>
  SetMetadata(
    CHECK_ALL_PERMISSIONS_KEY,
    permissions.map(([action, subject]) => ({ action, subject }) satisfies PermissionMetadata),
  );

/**
 * Require SuperAdmin role (manage all).
 *
 * @example
 * ```typescript
 * @RequireSuperAdmin()
 * @Post('dangerous')
 * dangerousAction() { ... }
 * ```
 */
export const RequireSuperAdmin = () => SetMetadata(REQUIRE_SUPER_ADMIN_KEY, true);

/**
 * Extract the current admin ID from the request.
 * Must be used after AdminAuthGuard.
 *
 * @example
 * ```typescript
 * @Get('me')
 * getProfile(@CurrentAdmin('adminId') adminId: string) { ... }
 *
 * @Get('me')
 * getProfile(@CurrentAdmin() admin: AdminJwtPayload) { ... }
 * ```
 */
export const CurrentAdmin = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Record<string, unknown>>();
    const admin = request['admin'] as Record<string, unknown> | undefined;

    if (!admin) {
      return undefined;
    }

    return data ? admin[data] : admin;
  },
);
