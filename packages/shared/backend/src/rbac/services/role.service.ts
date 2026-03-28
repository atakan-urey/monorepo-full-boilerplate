/**
 * Role Service - TypeORM
 *
 * Extends BaseService for role management.
 * Core functionality only - extend in your project for additional features.
 */

import { Repository, In } from 'typeorm';
import { BaseService } from '../../base/base.service.extended';
import type { Role } from '../typeorm/role.entity';
import type { Permission } from '../typeorm/permission.entity';

/**
 * Create role DTO
 */
export interface CreateRoleDto {
  key: string;
  name: string;
  description?: string;
  group?: string;
  isSystem?: boolean;
}

/**
 * Update role DTO
 */
export interface UpdateRoleDto {
  name?: string;
  description?: string;
  group?: string;
}

/**
 * Role Service for TypeORM
 *
 * @example
 * const roleService = new RoleService(
 *   dataSource.getRepository(Role),
 *   dataSource.getRepository(Permission)
 * );
 *
 * // Create role with permissions
 * const role = await roleService.create({ key: "editor", name: "Editor" });
 * await roleService.syncPermissions(role.id, ["perm1", "perm2"]);
 */
export default class RoleService extends BaseService<Role> {
  private permissionRepository: Repository<Permission>;

  constructor(repository: Repository<Role>, permissionRepository: Repository<Permission>) {
    super(repository, ['name', 'key']);
    this.permissionRepository = permissionRepository;
  }

  /**
   * Find role by key
   */
  async findByKey(key: string): Promise<Role | null> {
    return this.repository.findOne({ where: { key } });
  }

  /**
   * Find role with permissions
   */
  async findByIdWithPermissions(id: string): Promise<Role | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['permissions'],
    });
  }

  /**
   * Find all roles with permissions
   */
  async findAllWithPermissions(): Promise<Role[]> {
    return this.repository.find({
      relations: ['permissions'],
      order: { name: 'ASC' },
    });
  }

  /**
   * Sync permissions (replace all)
   */
  async syncPermissions(roleId: string, permissionIds: string[]): Promise<void> {
    const role = await this.findByIdWithPermissions(roleId);
    if (!role) throw new Error('Role not found');

    const permissions = await this.permissionRepository.find({
      where: { id: In(permissionIds) },
    });

    role.permissions = permissions;
    await this.repository.save(role);
  }

  /**
   * Check if role is system role (cannot be deleted)
   */
  async isSystemRole(id: string): Promise<boolean> {
    const role = await this.findById(id);
    return role?.isSystem ?? false;
  }
}
