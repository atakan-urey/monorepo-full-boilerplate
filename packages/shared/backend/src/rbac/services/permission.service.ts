/**
 * Permission Service - TypeORM
 *
 * Extends BaseService for permission management.
 * Core functionality only - extend in your project for additional features.
 */

import { Repository } from 'typeorm';
import { BaseService } from '../../base/base.service.extended';
import type { Permission } from '../typeorm/permission.entity';

/**
 * Create permission DTO
 */
export interface CreatePermissionDto {
  action: string;
  subject: string;
  title: string;
  description?: string;
  group?: string;
  conditions?: Record<string, unknown>;
}

/**
 * Permission Service for TypeORM
 *
 * @example
 * const permissionService = new PermissionService(
 *   dataSource.getRepository(Permission)
 * );
 *
 * const permissions = await permissionService.findBySubject("User");
 */
export default class PermissionService extends BaseService<Permission> {
  constructor(repository: Repository<Permission>) {
    super(repository, ['title', 'subject']);
  }

  /**
   * Find permission by action and subject
   */
  async findByActionSubject(action: string, subject: string): Promise<Permission | null> {
    return this.repository.findOne({
      where: { action: action as any, subject: subject as any },
    });
  }

  /**
   * Find all permissions for a subject
   */
  async findBySubject(subject: string): Promise<Permission[]> {
    return this.repository.find({
      where: { subject: subject as any },
      order: { action: 'ASC' },
    });
  }

  /**
   * Find all permissions in a group
   */
  async findByGroup(group: string): Promise<Permission[]> {
    return this.repository.find({
      where: { group: group as any },
      order: { subject: 'ASC', action: 'ASC' },
    });
  }
}
