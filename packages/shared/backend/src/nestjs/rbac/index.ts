/**
 * NestJS RBAC Module Exports
 *
 * CASL-based RBAC system for NestJS.
 * Supports both TypeORM (PostgreSQL/MySQL) and Mongoose (MongoDB).
 *
 * Guards, decorators, controllers, and module for admin panel endpoints.
 * Services are framework-agnostic and imported from ../../rbac/services/.
 */

// Module
export { RbacModule } from './rbac.module';

// Guards
export { RbacGuard } from './rbac.guard';
export {
  AdminAuthGuardBase,
  AdminAuthGuardTypeORM,
  AdminAuthGuardMongoose,
  createAdminAuthGuardTypeORM,
  createAdminAuthGuardMongoose,
} from './admin-auth.guard';

// Decorators
export {
  CHECK_PERMISSION_KEY,
  CHECK_ANY_PERMISSION_KEY,
  CHECK_ALL_PERMISSIONS_KEY,
  REQUIRE_SUPER_ADMIN_KEY,
  CheckPermission,
  CheckAnyPermission,
  CheckAllPermissions,
  RequireSuperAdmin,
  CurrentAdmin,
} from './rbac.decorators';
export type { PermissionMetadata } from './rbac.decorators';

// TypeORM Controllers
export { NestAdministratorController } from './administrator.controller';
export { NestRoleController } from './role.controller';
export { NestPermissionController } from './permission.controller';

// Mongoose Controllers
export { NestAdministratorMongoController } from './administrator-mongo.controller';
export { NestRoleMongoController } from './role-mongo.controller';
export { NestPermissionMongoController } from './permission-mongo.controller';
