/**
 * Role Controller - NestJS TypeORM
 *
 * Extends NestBaseController for role management.
 * Core functionality only - extend in your project for additional features.
 */

import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { NestBaseController } from '../base/nest-base.controller';
import RoleService from '../../rbac/services/role.service';
import type { Role } from '../../rbac/typeorm/role.entity';

/**
 * NestJS Role Controller for TypeORM
 *
 * Provides role CRUD with permission sync and system role protection.
 *
 * Inherits full CRUD from NestBaseController:
 * list, paginate, findById, create, updateById, deleteById, etc.
 *
 * @example
 * ```typescript
 * const roleService = new RoleService(
 *   dataSource.getRepository(Role),
 *   dataSource.getRepository(Permission),
 * );
 * const controller = new NestRoleController(roleService);
 * ```
 */
@Controller('admin/roles')
export class NestRoleController extends NestBaseController<Role> {
  protected service: RoleService;

  constructor(service: RoleService) {
    super();
    this.service = service;
  }

  /**
   * GET /admin/roles/with-permissions
   * List all roles with their permissions.
   */
  @Get('with-permissions')
  async listWithPermissions() {
    try {
      const roles = await this.service.findAllWithPermissions();
      return { success: true, data: roles };
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      throw new BadRequestException((error as any)?.message || 'Failed to list roles');
    }
  }

  /**
   * GET /admin/roles/:id/with-permissions
   * Get a single role with its permissions.
   */
  @Get(':id/with-permissions')
  async findByIdWithPermissions(@Param('id') id: string) {
    try {
      const role = await this.service.findByIdWithPermissions(id);

      if (!role) {
        throw new NotFoundException('Role not found');
      }

      return { success: true, data: role };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      throw new BadRequestException((error as any)?.message || 'Failed to find role');
    }
  }

  /**
   * PUT /admin/roles/:id/permissions
   * Sync permissions (replace all).
   */
  @Put(':id/permissions')
  @HttpCode(HttpStatus.OK)
  async syncPermissions(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    try {
      const permissionIds = body['permissionIds'];

      if (!Array.isArray(permissionIds)) {
        throw new BadRequestException('permissionIds must be an array');
      }

      await this.service.syncPermissions(id, permissionIds as string[]);

      const role = await this.service.findByIdWithPermissions(id);
      return { success: true, data: role };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      throw new BadRequestException((error as any)?.message || 'Failed to sync permissions');
    }
  }

  /**
   * Override delete to prevent system role deletion.
   * DELETE /admin/roles/:id
   */
  @Delete(':id')
  override async deleteById(@Param('id') id: string) {
    try {
      const isSystem = await this.service.isSystemRole(id);
      if (isSystem) {
        throw new ForbiddenException('Cannot delete system role');
      }

      const deleted = await this.service.softDelete(id);

      if (!deleted) {
        throw new NotFoundException('Role not found');
      }

      return { success: true, message: 'Role deleted' };
    } catch (error) {
      if (error instanceof ForbiddenException || error instanceof NotFoundException) {
        throw error;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      throw new BadRequestException((error as any)?.message || 'Failed to delete role');
    }
  }
}
