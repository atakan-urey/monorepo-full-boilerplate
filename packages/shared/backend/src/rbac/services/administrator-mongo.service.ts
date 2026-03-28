/**
 * Administrator Service - Mongoose
 *
 * Extends BaseMongoService for administrator management.
 * Core functionality only - extend in your project for additional features.
 */

import bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { BaseMongoService } from '../../base/base-mongo.service';
import type { AdministratorDocument } from '../mongoose/administrator.schema';
import type { RolePermissionDocument } from '../mongoose/role-permission.schema';
import type { PermissionRule } from '../casl/ability.types';
import { AbilityFactory, type AdministratorWithRole } from '../casl/ability.factory';
import type { PopulateFields } from '../../base/types';

const SALT_ROUNDS = 12;

/**
 * Create administrator DTO
 */
export interface CreateAdministratorMongoDto {
  email: string;
  password: string;
  displayName: string;
  phone?: string;
  avatarUrl?: string;
  roleId: string;
  isActive?: boolean;
}

/**
 * Update administrator DTO
 */
export interface UpdateAdministratorMongoDto {
  email?: string;
  displayName?: string;
  phone?: string;
  avatarUrl?: string;
  roleId?: string;
  isActive?: boolean;
}

/**
 * Administrator Service for Mongoose
 *
 * @example
 * const adminService = new AdministratorMongoService(
 *   AdministratorModel,
 *   RolePermissionModel
 * );
 */
export default class AdministratorMongoService extends BaseMongoService<AdministratorDocument> {
  private rolePermissionModel: Model<RolePermissionDocument>;

  constructor(
    model: Model<AdministratorDocument>,
    rolePermissionModel: Model<RolePermissionDocument>,
  ) {
    const populateFields: PopulateFields = {
      role: { path: 'role', select: 'name key isSystem group' },
    };

    super(model, {
      populateFields,
      searchableFields: ['email', 'displayName'],
    });

    this.rolePermissionModel = rolePermissionModel;
  }

  /**
   * Find administrator with role and permissions
   */
  async findByIdWithRole(id: string): Promise<any> {
    const admin = await this.model.findById(id).populate('role').lean();
    if (!admin) return null;

    const permissions = await this.loadRolePermissions(admin.role?._id);

    return {
      ...admin,
      id: admin._id.toString(),
      role: {
        ...admin.role,
        id: admin.role?._id.toString(),
        permissions,
      },
    };
  }

  /**
   * Find by email
   */
  async findByEmail(email: string): Promise<AdministratorDocument | null> {
    return this.model.findOne({ email: email.toLowerCase() });
  }

  /**
   * Find by email with role and permissions
   */
  async findByEmailWithRole(email: string): Promise<any> {
    const admin = await this.model.findOne({ email: email.toLowerCase() }).populate('role').lean();

    if (!admin) return null;

    const permissions = await this.loadRolePermissions(admin.role?._id);

    return {
      ...admin,
      id: admin._id.toString(),
      role: {
        ...admin.role,
        id: admin.role?._id.toString(),
        permissions,
      },
    };
  }

  /**
   * Load permissions for a role
   */
  private async loadRolePermissions(roleId: any): Promise<PermissionRule[]> {
    if (!roleId) return [];

    const rolePermissions = await this.rolePermissionModel
      .find({ role: roleId })
      .populate('permission')
      .lean();

    return rolePermissions.map((rp: any) => ({
      action: rp.permission.action,
      subject: rp.permission.subject,
      conditions: rp.permission.conditions,
    }));
  }

  /**
   * Create administrator with hashed password
   */
  async createWithPassword(data: CreateAdministratorMongoDto): Promise<AdministratorDocument> {
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    return this.create({
      email: data.email.toLowerCase(),
      passwordHash,
      displayName: data.displayName,
      phone: data.phone,
      avatarUrl: data.avatarUrl,
      role: data.roleId as any,
      isActive: data.isActive ?? true,
    } as Partial<AdministratorDocument>);
  }

  /**
   * Validate password and return admin with abilities
   */
  async validatePassword(
    email: string,
    password: string,
  ): Promise<{ admin: any; abilities: PermissionRule[] } | null> {
    const admin = await this.findByEmailWithRole(email);

    if (!admin || !admin.isActive) return null;

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) return null;

    const abilities = AbilityFactory.toJSON(
      AbilityFactory.createForAdmin(admin as unknown as AdministratorWithRole),
    );

    return { admin, abilities };
  }

  /**
   * Change password
   */
  async changePassword(id: string, newPassword: string): Promise<void> {
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await this.model.findByIdAndUpdate(id, { passwordHash });
  }

  /**
   * Update last login info
   */
  async updateLastLogin(id: string, ip: string): Promise<void> {
    await this.model.findByIdAndUpdate(id, {
      lastLoginAt: new Date(),
      lastLoginIp: ip,
    });
  }
}
