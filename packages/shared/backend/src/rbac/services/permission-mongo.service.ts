/**
 * Permission Service - Mongoose
 *
 * Extends BaseMongoService for permission management.
 * Core functionality only - extend in your project for additional features.
 */

import { Model } from 'mongoose';
import { BaseMongoService } from '../../base/base-mongo.service';
import type { PermissionDocument } from '../mongoose/permission.schema';

/**
 * Create permission DTO
 */
export interface CreatePermissionMongoDto {
  action: string;
  subject: string;
  title: string;
  description?: string;
  group?: string;
  conditions?: Record<string, unknown>;
}

/**
 * Permission Service for Mongoose
 *
 * @example
 * const permissionService = new PermissionMongoService(PermissionModel);
 * const permissions = await permissionService.findBySubject("User");
 */
export default class PermissionMongoService extends BaseMongoService<PermissionDocument> {
  constructor(model: Model<PermissionDocument>) {
    super(model, { searchableFields: ['title', 'subject'] });
  }

  /**
   * Find permission by action and subject
   */
  async findByActionSubject(action: string, subject: string): Promise<PermissionDocument | null> {
    return this.model.findOne({ action, subject });
  }

  /**
   * Find all permissions for a subject
   */
  async findBySubject(subject: string): Promise<PermissionDocument[]> {
    return this.model.find({ subject }).sort({ action: 1 });
  }

  /**
   * Find all permissions in a group
   */
  async findByGroup(group: string): Promise<PermissionDocument[]> {
    return this.model.find({ group }).sort({ subject: 1, action: 1 });
  }
}
