/**
 * CASL Mongoose Integration
 *
 * Provides document-level and field-level access control for MongoDB using CASL.
 *
 * @example
 * ```typescript
 * // In service
 * class ArticleService extends BaseMongoService<Article> {
 *   async findAccessible(ability: AppAbility) {
 *     return accessibleBy(ability, 'read', 'Article', this.model);
 *   }
 * }
 *
 * // In controller
 * const articles = await articleService.findAccessible(req.adminAbility);
 * ```
 */

import type { Model, Document, FilterQuery } from 'mongoose';
import type { AppAbility, PermissionAction, PermissionSubject } from './ability.types';

// Lazy import for optional dependency
let accessibleRecordsPlugin: typeof import('@casl/mongoose').accessibleRecordsPlugin | undefined;
let accessibleFieldsPlugin: typeof import('@casl/mongoose').accessibleFieldsPlugin | undefined;

/**
 * Load @casl/mongoose lazily to support optional peer dependency
 */
async function loadCaslMongoose() {
  if (!accessibleRecordsPlugin) {
    try {
      const caslMongoose = await import('@casl/mongoose');
      accessibleRecordsPlugin = caslMongoose.accessibleRecordsPlugin;
      accessibleFieldsPlugin = caslMongoose.accessibleFieldsPlugin;
    } catch {
      throw new Error(
        '@casl/mongoose is required for CASL MongoDB integration. ' +
          'Install it with: pnpm add @casl/mongoose',
      );
    }
  }
  return { accessibleRecordsPlugin, accessibleFieldsPlugin };
}

/**
 * Configuration for CASL Mongoose integration
 */
export interface CaslMongooseConfig {
  /** Fields that can never be selected (e.g., passwordHash) */
  forbiddenFields?: string[];
  /** Default action for accessibleBy queries */
  defaultAction?: PermissionAction;
}

/**
 * Build MongoDB filter from CASL ability conditions
 *
 * @param ability - CASL Ability instance
 * @param action - Permission action to check
 * @param subject - Permission subject (model name)
 * @returns MongoDB filter query
 *
 * @example
 * ```typescript
 * const filter = buildAccessibleFilter(ability, 'read', 'Article');
 * const articles = await Article.find(filter);
 * ```
 */
export function buildAccessibleFilter<T extends Document>(
  ability: AppAbility,
  action: PermissionAction,
  subject: PermissionSubject,
): FilterQuery<T> {
  // If user can do action on all subjects, no filter needed
  if (ability.can(action, 'all')) {
    return {};
  }

  // Get rules for this action+subject combination
  const rules = ability.rulesFor(action, subject);

  if (rules.length === 0) {
    // No rules = no access, return impossible filter
    return { _id: { $exists: false } } as FilterQuery<T>;
  }

  // Build OR conditions from rules with conditions
  const conditions: FilterQuery<T>[] = [];
  let hasUnconditionalAccess = false;

  for (const rule of rules) {
    if (rule.inverted) {
      // "cannot" rules - these need special handling
      continue;
    }

    if (!rule.conditions || Object.keys(rule.conditions).length === 0) {
      // Rule without conditions = full access
      hasUnconditionalAccess = true;
      break;
    }

    // Add conditions from rule
    conditions.push(rule.conditions as FilterQuery<T>);
  }

  if (hasUnconditionalAccess) {
    return {};
  }

  if (conditions.length === 0) {
    // No valid conditions = no access
    return { _id: { $exists: false } } as FilterQuery<T>;
  }

  if (conditions.length === 1) {
    return conditions[0]!;
  }

  return { $or: conditions } as FilterQuery<T>;
}

/**
 * Get accessible fields for a subject based on ability
 *
 * @param ability - CASL Ability instance
 * @param action - Permission action (read/update)
 * @param subject - Permission subject (model name)
 * @param allFields - All available fields on the model
 * @param forbiddenFields - Fields that should never be accessible
 * @returns Array of accessible field names
 *
 * @example
 * ```typescript
 * const fields = getAccessibleFields(ability, 'read', 'User', ['id', 'email', 'passwordHash'], ['passwordHash']);
 * // Returns ['id', 'email'] if user has read access
 * ```
 */
export function getAccessibleFields(
  ability: AppAbility,
  action: PermissionAction,
  subject: PermissionSubject,
  allFields: string[],
  forbiddenFields: string[] = [],
): string[] {
  // Remove forbidden fields first
  const safeFields = allFields.filter((f) => !forbiddenFields.includes(f));

  // If can manage all or can do action on all subjects
  if (ability.can('manage', 'all') || ability.can(action, 'all')) {
    return safeFields;
  }

  // Check each field
  return safeFields.filter((field) => {
    return ability.can(action, subject, field);
  });
}

/**
 * Check if user can access a specific document
 *
 * @param ability - CASL Ability instance
 * @param action - Permission action
 * @param subject - Permission subject
 * @param document - The document to check
 * @returns true if user can access the document
 *
 * @example
 * ```typescript
 * const article = await Article.findById(id);
 * if (!canAccessDocument(ability, 'read', 'Article', article)) {
 *   throw new ForbiddenError('Cannot access this article');
 * }
 * ```
 */
export function canAccessDocument<T extends Document>(
  ability: AppAbility,
  action: PermissionAction,
  subject: PermissionSubject,
  document: T | null,
): boolean {
  if (!document) return false;

  // Build the filter
  const filter = buildAccessibleFilter<T>(ability, action, subject);

  // If empty filter, user has full access
  if (Object.keys(filter).length === 0) {
    return true;
  }

  // If impossible filter, user has no access
  if (
    '_id' in filter &&
    filter['_id'] &&
    typeof filter['_id'] === 'object' &&
    '$exists' in filter['_id']
  ) {
    return false;
  }

  // Check if document matches the filter conditions
  return matchesFilter(document.toObject(), filter);
}

/**
 * Simple filter matcher for document-level checks
 */
function matchesFilter(doc: Record<string, unknown>, filter: FilterQuery<unknown>): boolean {
  for (const [key, value] of Object.entries(filter)) {
    if (key === '$or') {
      // OR: at least one condition must match
      const orConditions = value as FilterQuery<unknown>[];
      const anyMatch = orConditions.some((cond) => matchesFilter(doc, cond));
      if (!anyMatch) return false;
    } else if (key === '$and') {
      // AND: all conditions must match
      const andConditions = value as FilterQuery<unknown>[];
      const allMatch = andConditions.every((cond) => matchesFilter(doc, cond));
      if (!allMatch) return false;
    } else {
      // Simple field comparison
      const docValue = doc[key];

      if (typeof value === 'object' && value !== null) {
        // Handle operators like $eq, $in, etc.
        const ops = value as Record<string, unknown>;
        for (const [op, opValue] of Object.entries(ops)) {
          switch (op) {
            case '$eq':
              if (docValue !== opValue) return false;
              break;
            case '$ne':
              if (docValue === opValue) return false;
              break;
            case '$in':
              if (!Array.isArray(opValue) || !opValue.includes(docValue)) return false;
              break;
            case '$nin':
              if (Array.isArray(opValue) && opValue.includes(docValue)) return false;
              break;
            case '$gt':
              if (typeof docValue !== 'number' || docValue <= (opValue as number)) return false;
              break;
            case '$gte':
              if (typeof docValue !== 'number' || docValue < (opValue as number)) return false;
              break;
            case '$lt':
              if (typeof docValue !== 'number' || docValue >= (opValue as number)) return false;
              break;
            case '$lte':
              if (typeof docValue !== 'number' || docValue > (opValue as number)) return false;
              break;
            case '$exists':
              if (opValue && docValue === undefined) return false;
              if (!opValue && docValue !== undefined) return false;
              break;
          }
        }
      } else {
        // Direct value comparison
        if (String(docValue) !== String(value)) return false;
      }
    }
  }

  return true;
}

/**
 * Create a service mixin that adds CASL-based methods to BaseMongoService
 *
 * @example
 * ```typescript
 * class ArticleService extends withCaslMongo(BaseMongoService)<Article> {
 *   constructor() {
 *     super(ArticleModel);
 *   }
 * }
 *
 * // Usage
 * const articles = await articleService.findAccessible(ability, 'read', 'Article');
 * ```
 */
export interface CaslMongoMethods<T extends Document> {
  /**
   * Find all documents accessible by the given ability
   */
  findAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    additionalFilter?: FilterQuery<T>,
  ): Promise<T[]>;

  /**
   * Find one document accessible by the given ability
   */
  findOneAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    filter: FilterQuery<T>,
  ): Promise<T | null>;

  /**
   * Find by ID if accessible by the given ability
   */
  findByIdAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    id: string,
  ): Promise<T | null>;

  /**
   * Count documents accessible by the given ability
   */
  countAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    additionalFilter?: FilterQuery<T>,
  ): Promise<number>;

  /**
   * Update document if accessible by the given ability
   * Throws error if not accessible
   */
  updateByIdAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    id: string,
    data: Partial<T>,
  ): Promise<T | null>;

  /**
   * Delete document if accessible by the given ability
   * Throws error if not accessible
   */
  deleteByIdAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    id: string,
  ): Promise<T | null>;
}

/**
 * Helper class implementing CASL MongoDB methods
 * Can be used via composition or as a mixin
 */
export class CaslMongoHelper<T extends Document> implements CaslMongoMethods<T> {
  private model: Model<T>;
  // @ts-expect-error - Reserved for future use (field-level filtering)
  private config: CaslMongooseConfig;

  constructor(model: Model<T>, config: CaslMongooseConfig = {}) {
    this.model = model;
    this.config = config;
  }

  async findAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    additionalFilter: FilterQuery<T> = {},
  ): Promise<T[]> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, subject);
    const combinedFilter = {
      ...caslFilter,
      ...additionalFilter,
    } as FilterQuery<T>;

    return this.model.find(combinedFilter).exec();
  }

  async findOneAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    filter: FilterQuery<T>,
  ): Promise<T | null> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, subject);
    const combinedFilter = {
      ...caslFilter,
      ...filter,
    } as FilterQuery<T>;

    return this.model.findOne(combinedFilter).exec();
  }

  async findByIdAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    id: string,
  ): Promise<T | null> {
    const doc = await this.model.findById(id).exec();

    if (!doc) return null;

    if (!canAccessDocument(ability, action, subject, doc)) {
      return null;
    }

    return doc;
  }

  async countAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    additionalFilter: FilterQuery<T> = {},
  ): Promise<number> {
    const caslFilter = buildAccessibleFilter<T>(ability, action, subject);
    const combinedFilter = {
      ...caslFilter,
      ...additionalFilter,
    } as FilterQuery<T>;

    return this.model.countDocuments(combinedFilter).exec();
  }

  async updateByIdAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    id: string,
    data: Partial<T>,
  ): Promise<T | null> {
    const doc = await this.model.findById(id).exec();

    if (!doc) return null;

    if (!canAccessDocument(ability, action, subject, doc)) {
      throw new Error(`Access denied: Cannot ${action} this ${subject}`);
    }

    Object.assign(doc, data);
    return doc.save();
  }

  async deleteByIdAccessible(
    ability: AppAbility,
    action: PermissionAction,
    subject: PermissionSubject,
    id: string,
  ): Promise<T | null> {
    const doc = await this.model.findById(id).exec();

    if (!doc) return null;

    if (!canAccessDocument(ability, action, subject, doc)) {
      throw new Error(`Access denied: Cannot ${action} this ${subject}`);
    }

    return this.model.findByIdAndDelete(id).exec();
  }
}

/**
 * Apply CASL plugins to a Mongoose model
 *
 * @param schema - Mongoose schema to apply plugins to
 *
 * @example
 * ```typescript
 * const articleSchema = new Schema({ ... });
 * applyCaslPlugins(articleSchema);
 * ```
 */
export async function applyCaslPlugins(schema: import('mongoose').Schema): Promise<void> {
  const { accessibleRecordsPlugin: recordsPlugin, accessibleFieldsPlugin: fieldsPlugin } =
    await loadCaslMongoose();

  if (recordsPlugin) {
    schema.plugin(recordsPlugin);
  }

  if (fieldsPlugin) {
    schema.plugin(fieldsPlugin);
  }
}

/**
 * Ownership condition builder for common "own records" pattern
 *
 * @example
 * ```typescript
 * // In ability factory
 * can('read', 'Article', ownershipCondition('authorId', adminId));
 * can('update', 'Article', ownershipCondition('authorId', adminId));
 * ```
 */
export function ownershipCondition(ownerField: string, userId: string): Record<string, unknown> {
  return { [ownerField]: userId };
}

/**
 * Organization condition builder for multi-tenant patterns
 *
 * @example
 * ```typescript
 * // In ability factory
 * can('read', 'Document', organizationCondition('orgId', admin.organizationId));
 * ```
 */
export function organizationCondition(
  orgField: string,
  organizationId: string,
): Record<string, unknown> {
  return { [orgField]: organizationId };
}

/**
 * Status condition builder for status-based access
 *
 * @example
 * ```typescript
 * // Allow reading only published articles
 * can('read', 'Article', statusCondition('status', 'published'));
 *
 * // Allow reading draft/published but not archived
 * can('read', 'Article', statusCondition('status', ['draft', 'published']));
 * ```
 */
export function statusCondition(
  statusField: string,
  allowedStatuses: string | string[],
): Record<string, unknown> {
  if (Array.isArray(allowedStatuses)) {
    return { [statusField]: { $in: allowedStatuses } };
  }
  return { [statusField]: allowedStatuses };
}
