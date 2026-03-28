/**
 * Permission Controller - NestJS Mongoose
 *
 * Extends NestBaseMongoController for permission management.
 * Core functionality only - extend in your project for additional features.
 */

import { Controller } from '@nestjs/common';
import { NestBaseMongoController } from '../base/nest-base-mongo.controller';
import PermissionMongoService from '../../rbac/services/permission-mongo.service';
import type { PermissionDocument } from '../../rbac/mongoose/permission.schema';

/**
 * NestJS Permission Controller for Mongoose
 *
 * Uses NestBaseMongoController's CRUD methods:
 * list, paginate, findById, create, updateById, deleteById, etc.
 *
 * @example
 * ```typescript
 * const permissionService = new PermissionMongoService(PermissionModel);
 * const controller = new NestPermissionMongoController(permissionService);
 * ```
 */
@Controller('admin/permissions')
export class NestPermissionMongoController extends NestBaseMongoController<PermissionDocument> {
  protected service: PermissionMongoService;

  constructor(service: PermissionMongoService) {
    super();
    this.service = service;
  }

  // NestBaseMongoController provides: list, paginate, findById, create, updateById, deleteById
  // Extend with custom methods in your project if needed
}
