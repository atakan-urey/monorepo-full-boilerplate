/**
 * CASL-enabled Base Service for MongoDB (Mongoose)
 *
 * Extends BaseMongoService with CASL ability-based access control.
 * Use this when you need document-level and field-level permissions.
 *
 * @example
 * ```typescript
 * class ArticleService extends BaseMongoCaslService<Article> {
 *   // Define the CASL subject name for this service
 *   protected caslSubject = 'Article' as const;
 *
 *   constructor() {
 *     super(ArticleModel, {
 *       populateFields: { author: { path: 'author', select: 'name', public: true } },
 *       searchableFields: ['title', 'content'],
 *     });
 *   }
 * }
 *
 * // In controller
 * const articles = await articleService.findAllWithAbility(req.adminAbility);
 * const article = await articleService.findByIdWithAbility(req.adminAbility, id);
 * ```
 */

import { Document, Model, FilterQuery, UpdateQuery, PopulateOptions } from 'mongoose';
import { BaseMongoService } from './base-mongo.service';
import {
  buildAccessibleFilter,
  canAccessDocument,
  getAccessibleFields,
  type CaslMongooseConfig,
} from '../rbac/casl/mongoose.integration';
import type { AppAbility, PermissionAction, PermissionSubject } from '../rbac/casl/ability.types';
import type {
  PaginationOptions,
  PaginatedResult,
  CursorPaginationOptions,
  CursorPaginatedResponse,
  PopulateFields,
} from './types';

/**
 * Access denied error for CASL operations
 */
export class AccessDeniedError extends Error {
  public readonly statusCode = 403;
  public readonly code = 'ACCESS_DENIED';

  constructor(action: string, subject: string) {
    super(`Access denied: Cannot ${action} ${subject}`);
    this.name = 'AccessDeniedError';
  }
}

/**
 * Options for CASL-enabled service
 */
export interface BaseMongoCaslOptions {
  /** Populate field configurations */
  populateFields?: PopulateFields;
  /** Fields that can be searched */
  searchableFields?: string[];
  /** CASL configuration */
  casl?: CaslMongooseConfig;
}

/**
 * Base Service with CASL integration for MongoDB
 */
export abstract class BaseMongoCaslService<T extends Document> extends BaseMongoService<T> {
  /**
   * The CASL subject name for this service.
   * Override in subclass to match your ability definitions.
   *
   * @example
   * protected caslSubject = 'Article' as PermissionSubject;
   */
  protected abstract caslSubject: PermissionSubject;

  protected caslConfig: CaslMongooseConfig;

  constructor(model: Model<T>, options?: BaseMongoCaslOptions) {
    // Build options conditionally to satisfy exactOptionalPropertyTypes
    const baseOptions: { populateFields?: PopulateFields; searchableFields?: string[] } = {};
    if (options?.populateFields) {
      baseOptions.populateFields = options.populateFields;
    }
    if (options?.searchableFields) {
      baseOptions.searchableFields = options.searchableFields;
    }
    super(model, baseOptions);
    this.caslConfig = options?.casl || {};
  }

  // ============================================
  // CASL-enabled Read Operations
  // ============================================

  /**
   * Find all documents the user can access
   *
   * @param ability - CASL Ability instance
   * @param action - Permission action (default: 'read')
   * @param additionalFilter - Additional filter to apply
   * @param populateFields - Fields to populate
   */
  async findAllWithAbility(
    ability: AppAbility,
    action: PermissionAction = 'read',
    additionalFilter: FilterQuery<T> = {},
    populateFields?: string[],
  ): Promise<T[]> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, this.caslSubject);
    const combinedFilter = { ...caslFilter, ...additionalFilter } as FilterQuery<T>;

    const query = this.model.find(combinedFilter);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Find one document the user can access
   *
   * @param ability - CASL Ability instance
   * @param filter - Query filter
   * @param action - Permission action (default: 'read')
   * @param populateFields - Fields to populate
   */
  async findOneWithAbility(
    ability: AppAbility,
    filter: FilterQuery<T>,
    action: PermissionAction = 'read',
    populateFields?: string[],
  ): Promise<T | null> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, this.caslSubject);
    const combinedFilter = { ...caslFilter, ...filter } as FilterQuery<T>;

    const query = this.model.findOne(combinedFilter);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Find by ID if the user can access it
   *
   * @param ability - CASL Ability instance
   * @param id - Document ID
   * @param action - Permission action (default: 'read')
   * @param populateFields - Fields to populate
   * @returns Document or null if not found/not accessible
   */
  async findByIdWithAbility(
    ability: AppAbility,
    id: string,
    action: PermissionAction = 'read',
    populateFields?: string[],
  ): Promise<T | null> {
    const query = this.model.findById(id);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    const doc = await query.exec();

    if (!doc) return null;

    if (!canAccessDocument(ability, action, this.caslSubject, doc)) {
      return null;
    }

    return doc;
  }

  /**
   * Find by ID if the user can access it - throws if not accessible
   *
   * @param ability - CASL Ability instance
   * @param id - Document ID
   * @param action - Permission action (default: 'read')
   * @param populateFields - Fields to populate
   * @throws AccessDeniedError if not accessible
   */
  async findByIdWithAbilityOrThrow(
    ability: AppAbility,
    id: string,
    action: PermissionAction = 'read',
    populateFields?: string[],
  ): Promise<T> {
    const doc = await this.findByIdWithAbility(ability, id, action, populateFields);

    if (!doc) {
      throw new AccessDeniedError(action, this.caslSubject);
    }

    return doc;
  }

  /**
   * Count documents the user can access
   *
   * @param ability - CASL Ability instance
   * @param action - Permission action (default: 'read')
   * @param additionalFilter - Additional filter to apply
   */
  async countWithAbility(
    ability: AppAbility,
    action: PermissionAction = 'read',
    additionalFilter: FilterQuery<T> = {},
  ): Promise<number> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, this.caslSubject);
    const combinedFilter = { ...caslFilter, ...additionalFilter } as FilterQuery<T>;

    return this.model.countDocuments(combinedFilter);
  }

  // ============================================
  // CASL-enabled Write Operations
  // ============================================

  /**
   * Update by ID if the user can access it
   *
   * @param ability - CASL Ability instance
   * @param id - Document ID
   * @param data - Update data
   * @param action - Permission action (default: 'update')
   * @param populateFields - Fields to populate
   * @throws AccessDeniedError if not accessible
   */
  async updateByIdWithAbility(
    ability: AppAbility,
    id: string,
    data: UpdateQuery<T>,
    action: PermissionAction = 'update',
    populateFields?: string[],
  ): Promise<T | null> {
    // First check if user can access the document
    const existing = await this.model.findById(id).exec();

    if (!existing) return null;

    if (!canAccessDocument(ability, action, this.caslSubject, existing)) {
      throw new AccessDeniedError(action, this.caslSubject);
    }

    // Perform update
    const query = this.model.findByIdAndUpdate(id, data, { new: true });

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Delete by ID if the user can access it
   *
   * @param ability - CASL Ability instance
   * @param id - Document ID
   * @param action - Permission action (default: 'delete')
   * @throws AccessDeniedError if not accessible
   */
  async deleteByIdWithAbility(
    ability: AppAbility,
    id: string,
    action: PermissionAction = 'delete',
  ): Promise<T | null> {
    // First check if user can access the document
    const existing = await this.model.findById(id).exec();

    if (!existing) return null;

    if (!canAccessDocument(ability, action, this.caslSubject, existing)) {
      throw new AccessDeniedError(action, this.caslSubject);
    }

    return this.model.findByIdAndDelete(id).exec();
  }

  // ============================================
  // CASL-enabled Pagination
  // ============================================

  /**
   * Paginated list with CASL filtering
   *
   * @param ability - CASL Ability instance
   * @param options - Pagination options
   * @param additionalFilter - Additional filter to apply
   * @param action - Permission action (default: 'read')
   */
  async paginateWithAbility(
    ability: AppAbility,
    options: PaginationOptions,
    additionalFilter: FilterQuery<T> = {},
    action: PermissionAction = 'read',
  ): Promise<PaginatedResult<T>> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, this.caslSubject);
    const combinedFilter = { ...caslFilter, ...additionalFilter } as FilterQuery<T>;

    // Use the existing paginatePublic method with combined filter
    return this.paginatePublic(options, combinedFilter);
  }

  /**
   * Cursor-based pagination with CASL filtering
   *
   * @param ability - CASL Ability instance
   * @param options - Cursor pagination options
   * @param additionalFilter - Additional filter to apply
   * @param populateFields - Fields to populate
   * @param action - Permission action (default: 'read')
   */
  async paginateCursorWithAbility(
    ability: AppAbility,
    options: CursorPaginationOptions,
    additionalFilter: FilterQuery<T> = {},
    populateFields?: string[],
    action: PermissionAction = 'read',
  ): Promise<CursorPaginatedResponse<T>> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, this.caslSubject);
    const combinedFilter = { ...caslFilter, ...additionalFilter } as FilterQuery<T>;

    return this.paginateCursorPublic(options, combinedFilter, populateFields);
  }

  // ============================================
  // Field-level Access
  // ============================================

  /**
   * Get fields the user can read
   *
   * @param ability - CASL Ability instance
   * @param allFields - All available fields on the model
   */
  getReadableFields(ability: AppAbility, allFields: string[]): string[] {
    return getAccessibleFields(
      ability,
      'read',
      this.caslSubject,
      allFields,
      this.caslConfig.forbiddenFields,
    );
  }

  /**
   * Get fields the user can update
   *
   * @param ability - CASL Ability instance
   * @param allFields - All available fields on the model
   */
  getWritableFields(ability: AppAbility, allFields: string[]): string[] {
    return getAccessibleFields(
      ability,
      'update',
      this.caslSubject,
      allFields,
      this.caslConfig.forbiddenFields,
    );
  }

  /**
   * Check if user can perform action on this subject
   *
   * @param ability - CASL Ability instance
   * @param action - Permission action
   */
  can(ability: AppAbility, action: PermissionAction): boolean {
    return ability.can(action, this.caslSubject);
  }

  /**
   * Check if user can perform action on a specific document
   *
   * @param ability - CASL Ability instance
   * @param action - Permission action
   * @param document - Document to check
   */
  canAccess(ability: AppAbility, action: PermissionAction, document: T | null): boolean {
    return canAccessDocument(ability, action, this.caslSubject, document);
  }

  /**
   * Assert user can perform action on this subject
   *
   * @param ability - CASL Ability instance
   * @param action - Permission action
   * @throws AccessDeniedError if not allowed
   */
  assertCan(ability: AppAbility, action: PermissionAction): void {
    if (!ability.can(action, this.caslSubject)) {
      throw new AccessDeniedError(action, this.caslSubject);
    }
  }

  /**
   * Assert user can access a specific document
   *
   * @param ability - CASL Ability instance
   * @param action - Permission action
   * @param document - Document to check
   * @throws AccessDeniedError if not allowed
   */
  assertCanAccess(ability: AppAbility, action: PermissionAction, document: T | null): void {
    if (!canAccessDocument(ability, action, this.caslSubject, document)) {
      throw new AccessDeniedError(action, this.caslSubject);
    }
  }
}
