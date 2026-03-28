/**
 * RBAC Module Exports
 *
 * Role-Based Access Control system with CASL integration.
 * Supports both TypeORM (PostgreSQL/MySQL) and Mongoose (MongoDB).
 *
 * Core functionality only - extend in your project for additional features.
 */

// ============================================
// TypeORM (PostgreSQL/MySQL)
// ============================================

// Entities
export { Administrator } from './typeorm/administrator.entity';
export { Role } from './typeorm/role.entity';
export { Permission } from './typeorm/permission.entity';

// Services
export { default as AdministratorService } from './services/administrator.service';
export { default as RoleService } from './services/role.service';
export { default as PermissionService } from './services/permission.service';

// DTOs
export type {
  CreateAdministratorDto,
  UpdateAdministratorDto,
} from './services/administrator.service';
export type { CreateRoleDto, UpdateRoleDto } from './services/role.service';
export type { CreatePermissionDto } from './services/permission.service';

// ============================================
// Mongoose (MongoDB)
// ============================================

// Schemas & Factory Functions (preferred - lazy model registration)
export {
  getAdministratorModel,
  AdministratorSchema,
  type AdministratorDocument,
  type IAdministrator,
} from './mongoose/administrator.schema';
export { getRoleModel, RoleSchema, type RoleDocument, type IRole } from './mongoose/role.schema';
export {
  getPermissionModel,
  PermissionSchema,
  type PermissionDocument,
  type IPermission,
} from './mongoose/permission.schema';
export {
  getRolePermissionModel,
  RolePermissionSchema,
  type RolePermissionDocument,
} from './mongoose/role-permission.schema';

// Backward-compatible model aliases (register on import)
import { getAdministratorModel as _getAdminModel } from './mongoose/administrator.schema';
import { getRoleModel as _getRoleModel } from './mongoose/role.schema';
import { getPermissionModel as _getPermModel } from './mongoose/permission.schema';
import { getRolePermissionModel as _getRPModel } from './mongoose/role-permission.schema';

/** @deprecated Use getAdministratorModel() for lazy model registration */
export const AdministratorModel = _getAdminModel();
/** @deprecated Use getRoleModel() for lazy model registration */
export const RoleModel = _getRoleModel();
/** @deprecated Use getPermissionModel() for lazy model registration */
export const PermissionModel = _getPermModel();
/** @deprecated Use getRolePermissionModel() for lazy model registration */
export const RolePermissionModel = _getRPModel();

// Services
export { default as AdministratorMongoService } from './services/administrator-mongo.service';
export { default as RoleMongoService } from './services/role-mongo.service';
export { default as PermissionMongoService } from './services/permission-mongo.service';

// DTOs
export type {
  CreateAdministratorMongoDto,
  UpdateAdministratorMongoDto,
} from './services/administrator-mongo.service';
export type { CreateRoleMongoDto, UpdateRoleMongoDto } from './services/role-mongo.service';
export type { CreatePermissionMongoDto } from './services/permission-mongo.service';

// ============================================
// CASL Ability
// ============================================

export { AbilityFactory, type AdministratorWithRole } from './casl/ability.factory';
export type {
  PermissionAction,
  PermissionSubject,
  AppAbility,
  PermissionRule,
} from './casl/ability.types';

// CASL Mongoose Integration
export {
  buildAccessibleFilter,
  getAccessibleFields,
  canAccessDocument,
  CaslMongoHelper,
  applyCaslPlugins,
  ownershipCondition,
  organizationCondition,
  statusCondition,
  type CaslMongooseConfig,
  type CaslMongoMethods,
} from './casl/mongoose.integration';

// ============================================
// Auth Utilities
// ============================================

export {
  generateAdminToken,
  verifyAdminToken,
  type AdminJwtPayload,
  type AdminAuthConfig,
} from './utils/admin-auth.utils';

// ============================================
// Seed Data
// ============================================

export {
  generatePermissionsSeed,
  PERMISSION_ACTIONS,
  PERMISSION_SUBJECTS,
  DEFAULT_ROLES,
  type PermissionSeed,
} from './seed/permissions.seed';

export {
  seedRBACTypeORM,
  seedRBACMongoose,
  type SuperAdminConfig,
  type SeedResult,
} from './seed/super-admin.seed';
