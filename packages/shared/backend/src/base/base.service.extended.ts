import {
  DeepPartial,
  EntityManager,
  FindManyOptions,
  FindOptionsWhere,
  ObjectLiteral,
} from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { BaseServiceCore } from './base.service';
import type {
  CursorPaginationOptions,
  CursorPaginatedResponse,
  AggregateFunction,
  GroupByResult,
} from './types';
import type { FullTextSearchConfig } from '@boilerplate/types';

/**
 * Extended Base Service for TypeORM (PostgreSQL/MySQL)
 *
 * Extends BaseServiceCore with:
 * - Transaction support
 * - Batch operations (updateMany, deleteMany)
 * - findOrCreate / upsert
 * - Cursor-based pagination
 * - Field selection
 * - Bulk soft delete/restore
 * - findByIds
 * - Distinct / groupBy
 */
export class BaseService<T extends ObjectLiteral> extends BaseServiceCore<T> {
  constructor(
    repository: ConstructorParameters<typeof BaseServiceCore<T>>[0],
    searchableFields: (keyof T)[] = [],
    fullTextSearchConfig?: FullTextSearchConfig,
  ) {
    super(repository, searchableFields, fullTextSearchConfig);
  }

  // ============================================
  // Feature 1: Transaction Support
  // ============================================

  /**
   * Execute a callback within a database transaction.
   * The callback receives the EntityManager scoped to the transaction.
   *
   * @example
   * ```typescript
   * const result = await service.withTransaction(async (manager) => {
   *   const user = manager.getRepository(User).create({ ... });
   *   await manager.save(user);
   *   return user;
   * });
   * ```
   */
  async withTransaction<R>(callback: (entityManager: EntityManager) => Promise<R>): Promise<R> {
    return this.repository.manager.transaction(callback);
  }

  // ============================================
  // Feature 2: Batch Operations
  // ============================================

  /** Update multiple entities matching a condition. Returns affected count. */
  async updateMany(where: FindOptionsWhere<T>, data: QueryDeepPartialEntity<T>): Promise<number> {
    const result = await this.repository.update(where, data);
    return result.affected ?? 0;
  }

  /** Hard delete multiple entities matching a condition. Returns affected count. */
  async deleteMany(where: FindOptionsWhere<T>): Promise<number> {
    const result = await this.repository.delete(where);
    return result.affected ?? 0;
  }

  // ============================================
  // Feature 3: findOrCreate / Upsert
  // ============================================

  /**
   * Find an existing entity or create a new one if not found.
   * Returns the entity and a flag indicating whether it was created.
   */
  async findOrCreate(
    where: FindOptionsWhere<T>,
    createData: DeepPartial<T>,
  ): Promise<{ entity: T; created: boolean }> {
    const existing = await this.repository.findOne({ where });
    if (existing) {
      return { entity: existing, created: false };
    }
    const entity = this.repository.create(createData);
    const saved = await this.repository.save(entity);
    return { entity: saved, created: true };
  }

  /**
   * Insert or update on conflict using TypeORM's built-in upsert.
   * Note: TypeORM upsert does not return the entity, so a follow-up
   * findOne is performed. Wrap in withTransaction() for critical paths.
   *
   * @param data - Entity data to insert/update
   * @param conflictPaths - Column names that determine uniqueness
   */
  async upsert(data: DeepPartial<T>, conflictPaths: string[]): Promise<T> {
    await this.repository.upsert(data as QueryDeepPartialEntity<T>, conflictPaths);
    const where: Record<string, unknown> = {};
    for (const path of conflictPaths) {
      where[path] = (data as Record<string, unknown>)[path];
    }
    const entity = await this.repository.findOne({
      where: where as FindOptionsWhere<T>,
    });
    if (!entity) {
      throw new Error('Upsert succeeded but entity could not be retrieved');
    }
    return entity;
  }

  // ============================================
  // Feature 4: Cursor-based Pagination
  // ============================================

  /**
   * Cursor-based pagination for infinite scroll / real-time feeds.
   * Uses forward-only cursor strategy (fetch limit+1 to determine hasMore).
   *
   * Note: For best results, use a unique or near-unique sort field.
   * Non-unique fields (e.g., createdAt) may skip rows with identical values.
   */
  async paginateCursor(
    options: CursorPaginationOptions,
    where?: FindOptionsWhere<T>,
    relations?: string[],
  ): Promise<CursorPaginatedResponse<T>> {
    const { cursor, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;

    const queryBuilder = this.repository.createQueryBuilder('entity');

    if (where) {
      Object.entries(where).forEach(([key, value]) => {
        queryBuilder.andWhere(`entity.${key} = :${key}`, { [key]: value });
      });
    }

    if (cursor) {
      const op = sortOrder === 'asc' ? '>' : '<';
      const gte = sortOrder === 'asc' ? '>=' : '<=';
      // Tiebreaker: when sortBy is not unique, use (sortBy, id) composite comparison
      // This prevents skipping rows with identical sort values
      queryBuilder.andWhere(
        `(entity.${sortBy} ${op} :cursor OR (entity.${sortBy} = :cursor AND entity.id ${gte} :cursorId))`,
        { cursor, cursorId: options.cursorId ?? '' },
      );
    }

    if (relations) {
      relations.forEach((relation) => {
        queryBuilder.leftJoinAndSelect(`entity.${relation}`, relation);
      });
    }

    queryBuilder.orderBy(`entity.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');
    queryBuilder.addOrderBy('entity.id', sortOrder.toUpperCase() as 'ASC' | 'DESC'); // Tiebreaker for non-unique sort fields
    queryBuilder.take(limit + 1);

    const results = await queryBuilder.getMany();
    const hasMore = results.length > limit;
    const data = hasMore ? results.slice(0, limit) : results;

    const lastItem = data.length > 0 ? data[data.length - 1] : undefined;
    const nextCursor =
      hasMore && lastItem ? String((lastItem as Record<string, unknown>)[sortBy]) : null;
    const nextCursorId =
      hasMore && lastItem ? String((lastItem as Record<string, unknown>)['id']) : null;

    return { data, nextCursor, nextCursorId, hasMore };
  }

  // ============================================
  // Feature 6: Select Fields
  // ============================================

  /** Find all entities returning only specified fields */
  async findAllWithFields(fields: string[], options?: FindManyOptions<T>): Promise<Partial<T>[]> {
    const queryBuilder = this.repository.createQueryBuilder('entity');

    queryBuilder.select(fields.map((f) => `entity.${f}`));

    if (options?.where) {
      const whereObj = options.where as Record<string, unknown>;
      Object.entries(whereObj).forEach(([key, value]) => {
        queryBuilder.andWhere(`entity.${key} = :${key}`, { [key]: value });
      });
    }

    if (options?.relations) {
      (options.relations as string[]).forEach((relation) => {
        queryBuilder.leftJoinAndSelect(`entity.${relation}`, relation);
      });
    }

    return queryBuilder.getMany() as Promise<Partial<T>[]>;
  }

  // ============================================
  // Feature 7: Bulk Soft Delete / Restore
  // ============================================

  /** Soft delete multiple entities by IDs. Returns affected count. */
  async softDeleteMany(ids: string[]): Promise<number> {
    const result = await this.repository.softDelete(ids);
    return result.affected ?? 0;
  }

  /** Restore multiple soft-deleted entities by IDs. Returns affected count. */
  async restoreMany(ids: string[]): Promise<number> {
    const result = await this.repository.restore(ids);
    return result.affected ?? 0;
  }

  /** Soft delete entities matching criteria. Returns affected count. */
  async softDeleteWhere(where: FindOptionsWhere<T>): Promise<number> {
    const result = await this.repository.softDelete(where);
    return result.affected ?? 0;
  }

  /** Restore soft-deleted entities matching criteria. Returns affected count. */
  async restoreWhere(where: FindOptionsWhere<T>): Promise<number> {
    const result = await this.repository.restore(where);
    return result.affected ?? 0;
  }

  // ============================================
  // Feature 8: findByIds
  // ============================================

  /** Find multiple entities by an array of IDs */
  async findByIds(ids: string[], relations?: string[]): Promise<T[]> {
    const queryBuilder = this.repository.createQueryBuilder('entity').whereInIds(ids);

    if (relations) {
      relations.forEach((relation) => {
        queryBuilder.leftJoinAndSelect(`entity.${relation}`, relation);
      });
    }

    return queryBuilder.getMany();
  }

  /**
   * Find multiple entities by IDs with public-only relations.
   * Safe for use in public API endpoints where relations come from user input.
   */
  async findByIdsPublic(ids: string[], relations?: string[]): Promise<T[]> {
    const safeRelations = this.filterPublicRelations(relations);
    return this.findByIds(ids, safeRelations);
  }

  /**
   * Cursor-based pagination with public-only relations.
   * Safe for use in public API endpoints where relations come from user input.
   */
  async paginateCursorPublic(
    options: CursorPaginationOptions,
    where?: FindOptionsWhere<T>,
    relations?: string[],
  ): Promise<CursorPaginatedResponse<T>> {
    const safeRelations = this.filterPublicRelations(relations);
    return this.paginateCursor(options, where, safeRelations);
  }

  // ============================================
  // Feature 9: Distinct / GroupBy
  // ============================================

  /** Get distinct values of a field */
  async distinct(field: string, where?: FindOptionsWhere<T>): Promise<unknown[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('entity')
      .select(`DISTINCT entity.${field}`, field);

    if (where) {
      Object.entries(where).forEach(([key, value]) => {
        queryBuilder.andWhere(`entity.${key} = :${key}`, { [key]: value });
      });
    }

    const results = await queryBuilder.getRawMany();
    return results.map((r: Record<string, unknown>) => (r as Record<string, unknown>)[field]);
  }

  /** Group by a field with optional aggregation */
  async groupBy(
    field: string,
    aggregateField?: string,
    aggregateFunction: AggregateFunction = 'count',
  ): Promise<GroupByResult[]> {
    const queryBuilder = this.repository.createQueryBuilder('entity');

    queryBuilder.select(`entity.${field}`, 'group');

    if (aggregateField) {
      queryBuilder.addSelect(
        `${aggregateFunction.toUpperCase()}(entity.${aggregateField})`,
        'value',
      );
    } else {
      queryBuilder.addSelect('COUNT(*)', 'value');
    }

    queryBuilder.groupBy(`entity.${field}`);

    const results = await queryBuilder.getRawMany();
    return results.map((r: Record<string, unknown>) => ({
      group: String((r as Record<string, unknown>)['group']),
      value: Number((r as Record<string, unknown>)['value']),
    }));
  }
}
