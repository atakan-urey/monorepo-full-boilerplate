import { Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ObjectLiteral } from 'typeorm';
import type { FindOptionsWhere, DeepPartial } from 'typeorm';
import { BaseService } from '../../base/base.service.extended';
import type { PaginationOptions, CursorPaginationOptions, QueryParams } from '../../base/types';
import { ApiError, ConflictError, NotFoundError } from '../../errors';
import { safeJsonParse } from '@boilerplate/shared-utils/parse';
import {
  validateSortByField,
  filterAllowedFields,
  stripPaginationParams,
} from '../utils/query.utils';

/**
 * Check if error is a PostgreSQL unique constraint violation (code 23505).
 */
const isUniqueConstraintViolation = (error: unknown): boolean => {
  return (
    typeof error === 'object' &&
    error !== null &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (error as any).code === '23505'
  );
};

/**
 * Default sortable fields.
 */
const DEFAULT_SORTABLE_FIELDS = ['id', 'createdAt', 'updatedAt'];

/**
 * NestJS Base Controller for TypeORM (PostgreSQL/MySQL).
 * Provides standard CRUD endpoints with pagination, cursor pagination,
 * bulk operations, and field/sort/search validation.
 *
 * SECURITY: Uses public-safe service methods, validates sortBy/fields/searchFields
 * against whitelists, caps bulk operations at 100 items.
 *
 * IMPORTANT: Route ordering matters in NestJS. All static GET routes (meta, paginated,
 * one, cursor) MUST be declared before the wildcard @Get(':id') route, otherwise
 * NestJS will match those paths as :id parameters.
 */
export abstract class NestBaseController<T extends ObjectLiteral> {
  protected abstract service: BaseService<T>;

  /** Allowed fields for sorting. Override in subclass. Default: ["id", "createdAt", "updatedAt"] */
  protected allowedSortFields: string[] = DEFAULT_SORTABLE_FIELDS;

  /** Allowed fields for selection. If empty, all fields are allowed. Override to restrict. */
  protected allowedSelectFields: string[] = [];

  /** Allowed fields for search. If empty, uses service's searchableFields. Override to restrict. */
  protected allowedSearchFields: string[] = [];

  /**
   * Validate sortBy field against whitelist. Falls back to 'createdAt'.
   */
  protected validateSortBy(sortBy: string): string {
    return validateSortByField(sortBy, this.allowedSortFields);
  }

  /**
   * Validate and filter fields against whitelist.
   */
  protected validateFields(fields: string[]): string[] {
    return filterAllowedFields(fields, this.allowedSelectFields);
  }

  /**
   * Validate and filter search fields against whitelist.
   */
  protected validateSearchFields(fields: string[]): string[] {
    return filterAllowedFields(fields, this.allowedSearchFields);
  }

  // ============================================
  // CRUD Endpoints
  // ============================================

  /**
   * Create a new entity.
   * POST /
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: Record<string, unknown>) {
    try {
      const data = await this.service.create(body as DeepPartial<T>);
      return { success: true, data };
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Resource already exists');
      }
      throw error;
    }
  }

  /** List all entities (PUBLIC SAFE). Only loads public relations. GET / */
  @Get()
  async list(@Query('relations') relations?: string) {
    const parsedRelations = safeJsonParse<string[]>(relations, []);
    const data = await this.service.findAllPublic(undefined, parsedRelations);
    return { success: true, data };
  }

  /**
   * Get allowed configuration for this controller.
   * GET /meta
   */
  @Get('meta')
  async getMeta() {
    return {
      success: true,
      data: {
        allowedSortFields: this.allowedSortFields,
        allowedSelectFields: this.allowedSelectFields,
        allowedSearchFields: this.allowedSearchFields,
        publicRelations: this.service.getPublicRelations(),
      },
    };
  }

  /** Paginated list with search and sorting (PUBLIC SAFE). GET /paginated */
  @Get('paginated')
  async paginate(@Query() query: Record<string, string>) {
    const page = query['page'] ?? '1';
    const limit = query['limit'] ?? '10';
    const search = query['search'] ?? '';
    const searchFields = query['searchFields'];
    const sortBy = query['sortBy'] ?? 'createdAt';
    const sortOrder = query['sortOrder'] ?? 'desc';
    const relations = query['relations'];
    const fields = query['fields'];

    const safeSortBy = this.validateSortBy(sortBy);

    const requestedFields = safeJsonParse<string[]>(fields, []);
    const safeFields = this.validateFields(requestedFields);

    const requestedSearchFields = safeJsonParse<string[]>(searchFields, []);
    const safeSearchFields = this.validateSearchFields(requestedSearchFields);

    const options: PaginationOptions = {
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(parseInt(limit, 10) || 10, 100),
      search,
      searchFields: safeSearchFields,
      sortBy: safeSortBy,
      sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
      ...(safeFields.length > 0 && { fields: safeFields }),
    };

    const where = stripPaginationParams(query as QueryParams) as FindOptionsWhere<T>;
    const relationsArray = safeJsonParse<string[]>(relations, []);

    const result = await this.service.paginatePublic(options, where, relationsArray);
    return { success: true, ...result };
  }

  /**
   * Find one entity (PUBLIC SAFE).
   * GET /one
   */
  @Get('one')
  async findOne(@Query() query: Record<string, string>) {
    const relations = query['relations'];
    const relationsArray = safeJsonParse<string[]>(relations, []);

    const { relations: _relations, ...rest } = query;
    void _relations;

    const data = await this.service.findOnePublic(
      rest as unknown as FindOptionsWhere<T>,
      relationsArray,
    );

    if (!data) {
      throw new NotFoundError('Resource');
    }

    return { success: true, data };
  }

  /** Cursor-based paginated list (PUBLIC SAFE). GET /cursor */
  @Get('cursor')
  async cursorPaginate(@Query() query: Record<string, string>) {
    const cursor = query['cursor'];
    const limit = query['limit'] ?? '10';
    const sortBy = query['sortBy'] ?? 'createdAt';
    const sortOrder = query['sortOrder'] ?? 'desc';
    const relations = query['relations'];

    const safeSortBy = this.validateSortBy(sortBy);

    const options: CursorPaginationOptions = {
      ...(cursor !== undefined && { cursor: String(cursor) }),
      limit: Math.min(parseInt(limit, 10) || 10, 100),
      sortBy: safeSortBy,
      sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
    };

    const where = stripPaginationParams(query as QueryParams) as FindOptionsWhere<T>;
    const relationsArray = safeJsonParse<string[]>(relations, []);

    const result = await this.service.paginateCursorPublic(options, where, relationsArray);
    return { success: true, ...result };
  }

  /**
   * Find by ID (PUBLIC SAFE).
   * GET /:id
   *
   * NOTE: This wildcard route MUST be declared after all static GET routes
   * (meta, paginated, one, cursor) to prevent route shadowing.
   */
  @Get(':id')
  async findById(@Param('id') id: string, @Query('relations') relations?: string) {
    const parsedRelations = safeJsonParse<string[]>(relations, []);
    const data = await this.service.findByIdPublic(id, parsedRelations);

    if (!data) {
      throw new NotFoundError('Resource');
    }

    return { success: true, data };
  }

  /**
   * Update by ID.
   * PUT /:id
   */
  @Put(':id')
  async updateById(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    try {
      const data = await this.service.updateById(id, body as DeepPartial<T>);

      if (!data) {
        throw new NotFoundError('Resource');
      }

      return { success: true, data };
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Resource already exists');
      }
      throw error;
    }
  }

  /**
   * Soft delete by ID.
   * DELETE /:id
   */
  @Delete(':id')
  async deleteById(@Param('id') id: string) {
    const deleted = await this.service.softDelete(id);

    if (!deleted) {
      throw new NotFoundError('Resource');
    }

    return { success: true, message: 'Resource deleted successfully' };
  }

  /**
   * Hard delete by ID.
   * DELETE /:id/permanent
   */
  @Delete(':id/permanent')
  async hardDeleteById(@Param('id') id: string) {
    const deleted = await this.service.hardDelete(id);

    if (!deleted) {
      throw new NotFoundError('Resource');
    }

    return { success: true, message: 'Resource permanently deleted' };
  }

  /**
   * Restore soft-deleted entity.
   * POST /:id/restore
   */
  @Post(':id/restore')
  async restore(@Param('id') id: string) {
    const restored = await this.service.restore(id);

    if (!restored) {
      throw new NotFoundError('Resource');
    }

    return { success: true, message: 'Resource restored successfully' };
  }

  /**
   * Find multiple entities by IDs (PUBLIC SAFE).
   * POST /by-ids
   */
  @Post('by-ids')
  async findByIds(@Body() body: { ids: string[]; relations?: string[] }) {
    const { ids, relations } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      throw ApiError.badRequest('ids must be a non-empty array');
    }

    const safeIds = ids.slice(0, 100);
    const relationsArray = Array.isArray(relations) ? relations : [];

    const data = await this.service.findByIdsPublic(safeIds, relationsArray);
    return { success: true, data };
  }

  /**
   * Soft delete multiple entities by IDs.
   * POST /bulk-delete
   */
  @Post('bulk-delete')
  async bulkSoftDelete(@Body() body: { ids: string[] }) {
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      throw ApiError.badRequest('ids must be a non-empty array');
    }

    const safeIds = ids.slice(0, 100);
    const affected = await this.service.softDeleteMany(safeIds);
    return {
      success: true,
      message: `${affected} resources deleted successfully`,
      affected,
    };
  }

  /**
   * Restore multiple soft-deleted entities by IDs.
   * POST /bulk-restore
   */
  @Post('bulk-restore')
  async bulkRestore(@Body() body: { ids: string[] }) {
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      throw ApiError.badRequest('ids must be a non-empty array');
    }

    const safeIds = ids.slice(0, 100);
    const affected = await this.service.restoreMany(safeIds);
    return {
      success: true,
      message: `${affected} resources restored successfully`,
      affected,
    };
  }
}
