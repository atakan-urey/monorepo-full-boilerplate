/**
 * RBAC Module for NestJS
 *
 * Provides RBAC guards, decorators, and controllers for admin endpoints.
 * Supports both TypeORM (PostgreSQL/MySQL) and Mongoose (MongoDB).
 *
 * Usage: Import this module and register with your chosen DB backend.
 * The controllers use framework-agnostic services from ../../rbac/services/.
 *
 * @example TypeORM setup:
 * ```typescript
 * import { Module } from '@nestjs/common';
 * import { RbacModule } from '@boilerplate/shared-backend/nestjs';
 *
 * @Module({
 *   imports: [RbacModule],
 * })
 * export class AdminModule {}
 * ```
 *
 * @example Custom setup with guards:
 * ```typescript
 * import { Module } from '@nestjs/common';
 * import {
 *   RbacGuard,
 *   AdminAuthGuardTypeORM,
 *   NestAdministratorController,
 *   NestRoleController,
 *   NestPermissionController,
 * } from '@boilerplate/shared-backend/nestjs';
 *
 * @Module({
 *   controllers: [NestAdministratorController, NestRoleController, NestPermissionController],
 *   providers: [
 *     {
 *       provide: AdminAuthGuardTypeORM,
 *       useFactory: (repo) => new AdminAuthGuardTypeORM(repo, { jwtSecret: '...' }),
 *     },
 *     RbacGuard,
 *   ],
 * })
 * export class AdminModule {}
 * ```
 */

import { Module } from '@nestjs/common';
import { RbacGuard } from './rbac.guard';

/**
 * NestJS RBAC Module
 *
 * Exports the RbacGuard for use in other modules.
 * Controllers and auth guards should be registered in the consumer module
 * since they require project-specific service and config injection.
 */
@Module({
  providers: [RbacGuard],
  exports: [RbacGuard],
})
export class RbacModule {}
