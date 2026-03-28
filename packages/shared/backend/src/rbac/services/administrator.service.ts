/**
 * Administrator Service - TypeORM
 *
 * Extends BaseService for administrator management.
 * Core functionality only - extend in your project for additional features.
 */

import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { BaseService } from '../../base/base.service.extended';
import type { Administrator } from '../typeorm/administrator.entity';
import type { PermissionRule } from '../casl/ability.types';
import { AbilityFactory, type AdministratorWithRole } from '../casl/ability.factory';

const SALT_ROUNDS = 12;

/**
 * Create administrator DTO
 */
export interface CreateAdministratorDto {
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
export interface UpdateAdministratorDto {
  email?: string;
  displayName?: string;
  phone?: string;
  avatarUrl?: string;
  roleId?: string;
  isActive?: boolean;
}

/**
 * Administrator with role relation
 */
export interface AdministratorWithRoleEntity {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  phone: string | null;
  avatarUrl: string | null;
  roleId: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  lastLoginIp: string | null;
  createdAt: Date;
  updatedAt: Date;
  role: {
    id: string;
    name: string;
    isSystem: boolean;
    permissions: Array<{
      action: string;
      subject: string;
      conditions?: Record<string, unknown>;
    }>;
  };
}

/**
 * Administrator Service for TypeORM
 *
 * @example
 * const adminService = new AdministratorService(dataSource.getRepository(Administrator));
 *
 * // Validate login
 * const result = await adminService.validatePassword("admin@example.com", "password");
 */
export default class AdministratorService extends BaseService<Administrator> {
  constructor(repository: Repository<Administrator>) {
    super(repository, ['email', 'displayName']);
  }

  /**
   * Find administrator with role and permissions
   */
  async findByIdWithRole(id: string): Promise<AdministratorWithRoleEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['role', 'role.permissions'],
    }) as Promise<AdministratorWithRoleEntity | null>;
  }

  /**
   * Find by email
   */
  async findByEmail(email: string): Promise<Administrator | null> {
    return this.repository.findOne({
      where: { email: email.toLowerCase() },
    });
  }

  /**
   * Find by email with role and permissions
   */
  async findByEmailWithRole(email: string): Promise<AdministratorWithRoleEntity | null> {
    return this.repository.findOne({
      where: { email: email.toLowerCase() },
      relations: ['role', 'role.permissions'],
    }) as Promise<AdministratorWithRoleEntity | null>;
  }

  /**
   * Create administrator with hashed password
   */
  async createWithPassword(data: CreateAdministratorDto): Promise<Administrator> {
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const createData: Record<string, unknown> = {
      email: data.email.toLowerCase(),
      passwordHash,
      displayName: data.displayName,
      roleId: data.roleId,
      isActive: data.isActive ?? true,
    };

    if (data.phone !== undefined) {
      createData['phone'] = data.phone;
    }
    if (data.avatarUrl !== undefined) {
      createData['avatarUrl'] = data.avatarUrl;
    }

    return this.create(createData as any);
  }

  /**
   * Validate password and return admin with abilities
   */
  async validatePassword(
    email: string,
    password: string,
  ): Promise<{ admin: AdministratorWithRoleEntity; abilities: PermissionRule[] } | null> {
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
    await this.repository.update(id, { passwordHash });
  }

  /**
   * Update last login info
   */
  async updateLastLogin(id: string, ip: string): Promise<void> {
    await this.repository.update(id, {
      lastLoginAt: new Date(),
      lastLoginIp: ip,
    });
  }
}
