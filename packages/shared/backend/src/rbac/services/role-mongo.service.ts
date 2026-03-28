/**
 * Role Service - Mongoose
 *
 * Extends BaseMongoService for role management.
 * Core functionality only - extend in your project for additional features.
 */

import { Model } from 'mongoose';
import { BaseMongoService } from '../../base/base-mongo.service';
import type { RoleDocument } from '../mongoose/role.schema';
import type { RolePermissionDocument } from '../mongoose/role-permission.schema';
import type { PermissionDocument } from '../mongoose/permission.schema';

/**
 * Create role DTO
 */
export interface CreateRoleMongoDto {
  key: string;
  name: string;
  description?: string;
  group?: string;
  isSystem?: boolean;
}

/**
 * Update role DTO
 */
export interface UpdateRoleMongoDto {
  name?: string;
  description?: string;
  group?: string;
}

/**
 * Role Service for Mongoose
 *
 * @example
 * const roleService = new RoleMongoService(
 *   RoleModel,
 *   RolePermissionModel,
 *   PermissionModel
 * );
 */
export default class RoleMongoService extends BaseMongoService<RoleDocument> {
  private rolePermissionModel: Model<RolePermissionDocument>;
  // Reserved for future use (permission lookups)
  // @ts-expect-error - Reserved for future use
  private _permissionModel: Model<PermissionDocument>;

  constructor(
    model: Model<RoleDocument>,
    rolePermissionModel: Model<RolePermissionDocument>,
    permissionModel: Model<PermissionDocument>,
  ) {
    super(model, { searchableFields: ['name', 'key'] });
    this.rolePermissionModel = rolePermissionModel;
    this._permissionModel = permissionModel;
  }

  /**
   * Find role by key
   */
  async findByKey(key: string): Promise<RoleDocument | null> {
    return this.model.findOne({ key });
  }

  /**
   * Find role with permissions
   */
  async findByIdWithPermissions(id: string): Promise<any> {
    const role = await this.model.findById(id).lean();
    if (!role) return null;

    const permissions = await this.loadPermissions(role._id);

    return {
      ...role,
      id: role._id.toString(),
      permissions,
    };
  }

  /**
   * Find all roles with permissions
   */
  async findAllWithPermissions(): Promise<any[]> {
    const roles = await this.model.find().sort({ name: 1 }).lean();

    return Promise.all(
      roles.map(async (role) => ({
        ...role,
        id: role._id.toString(),
        permissions: await this.loadPermissions(role._id),
      })),
    );
  }

  /**
   * Load permissions for a role
   */
  private async loadPermissions(roleId: any): Promise<any[]> {
    const rolePermissions = await this.rolePermissionModel
      .find({ role: roleId })
      .populate('permission')
      .lean();

    return rolePermissions.map((rp: any) => ({
      id: rp.permission._id.toString(),
      action: rp.permission.action,
      subject: rp.permission.subject,
      title: rp.permission.title,
      conditions: rp.permission.conditions,
    }));
  }

  /**
   * Sync permissions (replace all)
   */
  async syncPermissions(roleId: string, permissionIds: string[]): Promise<void> {
    // Remove all existing
    await this.rolePermissionModel.deleteMany({ role: roleId });

    // Add new ones
    await Promise.all(
      permissionIds.map((permissionId) =>
        this.rolePermissionModel.create({
          role: roleId,
          permission: permissionId,
        }),
      ),
    );
  }

  /**
   * Check if role is system role (cannot be deleted)
   */
  async isSystemRole(id: string): Promise<boolean> {
    const role = await this.findById(id);
    return role?.isSystem ?? false;
  }
}
