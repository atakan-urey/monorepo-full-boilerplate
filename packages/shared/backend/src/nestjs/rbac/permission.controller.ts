/**
 * Permission Controller - NestJS TypeORM
 *
 * Extends NestBaseController for permission management.
 * Core functionality only - extend in your project for additional features.
 */

import { Controller } from '@nestjs/common';
import { NestBaseController } from '../base/nest-base.controller';
import PermissionService from '../../rbac/services/permission.service';
import type { Permission } from '../../rbac/typeorm/permission.entity';

/**
 * NestJS Permission Controller for TypeORM
 *
 * Uses NestBaseController's CRUD methods:
 * list, paginate, findById, create, updateById, deleteById, etc.
 *
 * @example
 * ```typescript
 * const permissionService = new PermissionService(
 *   dataSource.getRepository(Permission),
 * );
 * const controller = new NestPermissionController(permissionService);
 * ```
 */
@Controller('admin/permissions')
export class NestPermissionController extends NestBaseController<Permission> {
  protected service: PermissionService;

  constructor(service: PermissionService) {
    super();
    this.service = service;
  }

  // NestBaseController provides: list, paginate, findById, create, updateById, deleteById
  // Extend with custom methods in your project if needed
}
