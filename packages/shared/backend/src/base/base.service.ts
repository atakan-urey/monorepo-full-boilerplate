import {
  DeepPartial,
  FindManyOptions,
  FindOneOptions,
  ObjectLiteral,
  Repository,
  FindOptionsWhere,
  SelectQueryBuilder,
} from 'typeorm';
import { PaginationOptions, PaginatedResult } from './types';
import type {
  FullTextSearchConfig,
  FullTextSearchOptions,
  FullTextSearchResult,
  PaginatedFullTextSearchResponse,
} from '@boilerplate/types';
import { applyFullTextSearch } from './full-text-search';
import { toTypeORMWhere } from './advanced-filters';

/**
 * Base Service for TypeORM (PostgreSQL/MySQL)
 * Provides CRUD operations with pagination, search, and soft delete support
 */
export class BaseServiceCore<T extends ObjectLiteral> {
  protected repository: Repository<T>;
  protected searchableFields: (keyof T)[];
  protected fullTextSearchConfig?: FullTextSearchConfig | undefined;
  /**
   * Relations that are safe for public API access.
   * Only these relations can be loaded via public endpoints.
   */
  protected publicRelations: string[];

  constructor(
    repository: Repository<T>,
    searchableFields: (keyof T)[] = [],
    fullTextSearchConfig?: FullTextSearchConfig,
    /**
     * Relations that are safe for public API access.
     * @example ['profile', 'posts'] // Only these can be requested via API
     */
    publicRelations: string[] = [],
  ) {
    this.repository = repository;
    this.searchableFields = searchableFields;
    this.fullTextSearchConfig = fullTextSearchConfig;
    this.publicRelations = publicRelations;
  }

  /**
   * Filter relations to only include those marked as public.
   * @param relations - Requested relations
   * @returns Relations that are in the publicRelations whitelist
   */
  protected filterPublicRelations(relations?: string[]): string[] {
    if (!relations?.length) return [];
    return relations.filter((r) => this.publicRelations.includes(r));
  }

  /**
   * Create a new entity
   */
  async create(data: DeepPartial<T>): Promise<T> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  /**
   * Create multiple entities
   */
  async createMany(data: DeepPartial<T>[]): Promise<T[]> {
    const entities = this.repository.create(data);
    return this.repository.save(entities);
  }

  /**
   * Find all entities with optional filters
   */
  async findAll(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find(options);
  }

  /**
   * Find one entity
   */
  async findOne(options: FindOneOptions<T>): Promise<T | null> {
    return this.repository.findOne(options);
  }

  /**
   * Find by ID
   */
  async findById(id: string, relations?: string[]): Promise<T | null> {
    const options: FindOneOptions<T> = {
      where: { id } as unknown as FindOptionsWhere<T>,
    };
    if (relations && relations.length > 0) {
      options.relations = relations;
    }
    return this.repository.findOne(options);
  }

  /**
   * Update an entity by ID
   */
  async updateById(id: string, data: DeepPartial<T>): Promise<T | null> {
    const entity = await this.findById(id);
    if (!entity) return null;

    this.repository.merge(entity, data);
    return this.repository.save(entity);
  }

  /**
   * Update entities by query
   */
  async updateByQuery(where: FindOptionsWhere<T>, data: DeepPartial<T>): Promise<T | null> {
    const entity = await this.repository.findOne({ where });
    if (!entity) return null;

    this.repository.merge(entity, data);
    return this.repository.save(entity);
  }

  /**
   * Soft delete by ID
   */
  async softDelete(id: string): Promise<boolean> {
    const result = await this.repository.softDelete(id);
    return (result.affected ?? 0) > 0;
  }

  /**
   * Hard delete by ID
   */
  async hardDelete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  /**
   * Restore soft-deleted entity
   */
  async restore(id: string): Promise<boolean> {
    const result = await this.repository.restore(id);
    return (result.affected ?? 0) > 0;
  }

  /**
   * Count entities
   */
  async count(where?: FindOptionsWhere<T>): Promise<number> {
    const options: FindManyOptions<T> = {};
    if (where) {
      options.where = where;
    }
    return this.repository.count(options);
  }

  /**
   * Check if entity exists
   */
  async exists(where: FindOptionsWhere<T>): Promise<boolean> {
    const count = await this.repository.count({ where });
    return count > 0;
  }

  /**
   * Paginated list with search and sorting
   */
  async paginate(
    options: PaginationOptions,
    where?: FindOptionsWhere<T>,
    relations?: string[],
  ): Promise<PaginatedResult<T>> {
    const {
      page = 1,
      limit = 10,
      search = '',
      searchFields = [],
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = options;

    const skip = (page - 1) * limit;
    const fieldsToSearch =
      searchFields.length > 0 ? searchFields : (this.searchableFields as string[]);

    // Build query
    const queryBuilder = this.repository.createQueryBuilder('entity');

    // Apply field selection
    if (options.fields && options.fields.length > 0) {
      queryBuilder.select(options.fields.map((f) => `entity.${f}`));
    }

    // Apply where conditions
    if (where) {
      Object.entries(where).forEach(([key, value]) => {
        queryBuilder.andWhere(`entity.${key} = :${key}`, { [key]: value });
      });
    }

    // Apply advanced filters
    if (options.advancedFilters && options.advancedFilters.length > 0) {
      const advancedWhere = toTypeORMWhere<T>(options.advancedFilters);
      Object.entries(advancedWhere).forEach(([key, value]) => {
        queryBuilder.andWhere({ [key]: value });
      });
    }

    // Apply search
    // NOTE: ILIKE is PostgreSQL-specific. For MySQL, use LIKE (case-insensitive by default with utf8 collation)
    if (search && fieldsToSearch.length > 0) {
      const searchConditions = fieldsToSearch
        .map((field) => `entity.${field} ILIKE :search`)
        .join(' OR ');
      queryBuilder.andWhere(`(${searchConditions})`, { search: `%${search}%` });
    }

    // Apply relations
    if (relations) {
      relations.forEach((relation) => {
        queryBuilder.leftJoinAndSelect(`entity.${relation}`, relation);
      });
    }

    // Apply sorting
    queryBuilder.orderBy(`entity.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Apply pagination
    queryBuilder.skip(skip).take(limit);

    // Execute query
    const [data, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  /**
   * Full-text search using PostgreSQL tsvector with pagination.
   * Requires fullTextSearchConfig to be set in the constructor.
   *
   * @example
   * ```typescript
   * const results = await userService.fullTextSearch(
   *   { query: 'ali', prefixMatch: true, includeRank: true },
   *   { page: 1, limit: 20 }
   * );
   * ```
   */
  async fullTextSearch(
    searchOptions: FullTextSearchOptions,
    paginationOptions?: { page?: number; limit?: number },
    where?: FindOptionsWhere<T>,
    relations?: string[],
  ): Promise<PaginatedFullTextSearchResponse<T>> {
    if (!this.fullTextSearchConfig) {
      throw new Error(
        'Full-text search is not configured. Pass FullTextSearchConfig to the constructor.',
      );
    }

    const page = paginationOptions?.page ?? 1;
    const limit = paginationOptions?.limit ?? 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository.createQueryBuilder('entity');

    // Where conditions
    if (where) {
      Object.entries(where).forEach(([key, value]) => {
        queryBuilder.andWhere(`entity.${key} = :${key}`, { [key]: value });
      });
    }

    // Relations
    if (relations) {
      relations.forEach((relation) => {
        queryBuilder.leftJoinAndSelect(`entity.${relation}`, relation);
      });
    }

    // Full-text search
    applyFullTextSearch(queryBuilder, this.fullTextSearchConfig, searchOptions, 'entity');

    // Pagination
    queryBuilder.skip(skip).take(limit);

    const [rawResults, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    const data: FullTextSearchResult<T>[] = rawResults.map((item) => ({
      data: item,
      rank: (item as Record<string, unknown>)['search_rank'] as number | undefined,
      headline: searchOptions.includeHeadline
        ? this.extractHeadlines(item, searchOptions.headlineFields || [])
        : undefined,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  /**
   * Extract headline columns from raw query result
   */
  private extractHeadlines(item: unknown, fields: string[]): Record<string, string> {
    const headlines: Record<string, string> = {};
    const record = item as Record<string, unknown>;
    fields.forEach((field) => {
      const key = `headline_${field}`;
      if (record[key]) {
        headlines[field] = record[key] as string;
      }
    });
    return headlines;
  }

  /**
   * Get query builder for complex queries
   */
  createQueryBuilder(alias: string = 'entity'): SelectQueryBuilder<T> {
    return this.repository.createQueryBuilder(alias);
  }

  // ============================================
  // Public API Safe Methods
  // ============================================
  // These methods only allow relations marked in publicRelations
  // Use these in controllers that accept user input for relations

  /**
   * Find by ID with public-only relations.
   * Safe for use in public API endpoints where relations come from user input.
   */
  async findByIdPublic(id: string, relations?: string[]): Promise<T | null> {
    const safeRelations = this.filterPublicRelations(relations);
    const options: FindOneOptions<T> = {
      where: { id } as unknown as FindOptionsWhere<T>,
    };
    if (safeRelations.length > 0) {
      options.relations = safeRelations;
    }
    return this.repository.findOne(options);
  }

  /**
   * Find one with public-only relations.
   * Safe for use in public API endpoints where relations come from user input.
   */
  async findOnePublic(where: FindOptionsWhere<T>, relations?: string[]): Promise<T | null> {
    const safeRelations = this.filterPublicRelations(relations);
    const options: FindOneOptions<T> = { where };
    if (safeRelations.length > 0) {
      options.relations = safeRelations;
    }
    return this.repository.findOne(options);
  }

  /**
   * Find all with public-only relations.
   * Safe for use in public API endpoints where relations come from user input.
   */
  async findAllPublic(where?: FindOptionsWhere<T>, relations?: string[]): Promise<T[]> {
    const safeRelations = this.filterPublicRelations(relations);
    const options: FindManyOptions<T> = {};
    if (where) {
      options.where = where;
    }
    if (safeRelations.length > 0) {
      options.relations = safeRelations;
    }
    return this.repository.find(options);
  }

  /**
   * Paginated list with public-only relations.
   * Safe for use in public API endpoints where relations come from user input.
   */
  async paginatePublic(
    options: PaginationOptions,
    where?: FindOptionsWhere<T>,
    relations?: string[],
  ): Promise<PaginatedResult<T>> {
    const safeRelations = this.filterPublicRelations(relations);
    return this.paginate(options, where, safeRelations);
  }

  /**
   * Get list of public relation names.
   * Useful for documentation or validation in controllers.
   */
  getPublicRelations(): string[] {
    return [...this.publicRelations];
  }
}
