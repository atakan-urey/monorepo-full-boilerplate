import { Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { Document } from 'mongoose';
import type { UpdateQuery } from 'mongoose';
import { BaseMongoService } from '../../base/base-mongo.service';
import type { PaginationOptions, CursorPaginationOptions, QueryParams } from '../../base/types';
import { ApiError, ConflictError, NotFoundError } from '../../errors';
import { safeJsonParse } from '@boilerplate/shared-utils/parse';
import {
  validateSortByField,
  filterAllowedFields,
  stripPaginationParamsMongo,
} from '../utils/query.utils';

/**
 * Check if error is a MongoDB unique constraint violation (code 11000).
 */
const isUniqueConstraintViolation = (error: unknown): boolean => {
  return (
    typeof error === 'object' &&
    error !== null &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (error as any).code === 11000
  );
};

/**
 * Default sortable fields for MongoDB.
 */
const DEFAULT_SORTABLE_FIELDS = ['_id', 'createdAt', 'updatedAt'];

/**
 * NestJS Base Controller for MongoDB (Mongoose).
 *
 * Provides standard CRUD endpoints with pagination, cursor pagination,
 * populate support, and field/sort/search validation.
 *
 * SECURITY NOTES:
 * - Uses public-safe service methods (only public populate fields loaded)
 * - Validates sortBy against allowedSortFields whitelist
 * - Caps bulk operations at 100 items
 * - All errors propagate to NestJS exception filters
 *
 * IMPORTANT: Route ordering matters in NestJS. All static GET routes (meta,
 * paginated, query, one, count, cursor) MUST be declared before the wildcard
 * @Get(':id') route, otherwise NestJS will match those paths as :id parameters.
 */
export abstract class NestBaseMongoController<T extends Document> {
  protected abstract service: BaseMongoService<T>;

  /**
   * Allowed fields for sorting. Override in subclass.
   * Default: ["_id", "createdAt", "updatedAt"]
   */
  protected allowedSortFields: string[] = DEFAULT_SORTABLE_FIELDS;

  /**
   * Allowed fields for selection. If empty, all fields are allowed (UNSAFE).
   * Override in subclass to restrict field selection.
   */
  protected allowedSelectFields: string[] = [];

  /**
   * Allowed fields for search. If empty, uses service's searchableFields.
   * Override in subclass to restrict searchable fields.
   */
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
   * Create a new document.
   * POST /
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: Record<string, unknown>) {
    try {
      const { populate, ...docData } = body;
      const populateFields = safeJsonParse<string[]>(populate, []);
      const data = await this.service.create(docData as Partial<T>, populateFields);
      return { success: true, data };
    } catch (error: unknown) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Resource already exists');
      }
      throw error;
    }
  }

  /**
   * List all documents (PUBLIC SAFE).
   * GET /
   *
   * Only loads populate fields marked as public in the service.
   */
  @Get()
  async list(@Query('populate') populate?: string) {
    const populateFields = safeJsonParse<string[]>(populate, []);
    const data = await this.service.findAllPublic({}, populateFields);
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
        publicPopulateFields: this.service.getPublicPopulateFields(),
      },
    };
  }

  /**
   * Paginated list with search and sorting (PUBLIC SAFE).
   * GET /paginated
   *
   * Security: validates sortBy, fields, and searchFields against whitelists.
   */
  @Get('paginated')
  async paginate(@Query() query: Record<string, string>) {
    const page = query['page'] ?? '1';
    const limit = query['limit'] ?? '10';
    const search = query['search'] ?? '';
    const searchFields = query['searchFields'];
    const sortBy = query['sortBy'] ?? 'createdAt';
    const sortOrder = query['sortOrder'] ?? 'desc';
    const populate = query['populate'];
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
      populate: safeJsonParse<string[]>(populate, []),
      ...(safeFields.length > 0 && { fields: safeFields }),
    };

    const filter = stripPaginationParamsMongo(query as QueryParams);
    const result = await this.service.paginatePublic(options, filter);
    return { success: true, ...result };
  }

  /**
   * List by query parameters (PUBLIC SAFE).
   * GET /query
   *
   * Only loads populate fields marked as public in the service.
   */
  @Get('query')
  async listByQuery(@Query() query: Record<string, string>) {
    const populate = query['populate'];
    const populateFields = safeJsonParse<string[]>(populate, []);

    const { populate: _populate, ...rest } = query;
    void _populate;

    const filter = stripPaginationParamsMongo(rest as QueryParams);
    const data = await this.service.findAllPublic(filter, populateFields);
    return { success: true, data };
  }

  /**
   * Find one document (PUBLIC SAFE).
   * GET /one
   */
  @Get('one')
  async findOne(@Query() query: Record<string, string>) {
    const populate = query['populate'];
    const populateFields = safeJsonParse<string[]>(populate, []);

    const { populate: _populate, ...rest } = query;
    void _populate;

    const filter = stripPaginationParamsMongo(rest as QueryParams);
    const data = await this.service.findOnePublic(filter, populateFields);

    if (!data) {
      throw new NotFoundError('Resource');
    }

    return { success: true, data };
  }

  /**
   * Count documents.
   * GET /count
   */
  @Get('count')
  async count(@Query() query: Record<string, string>) {
    const filter = stripPaginationParamsMongo(query as QueryParams);
    const total = await this.service.count(filter);
    return { success: true, data: { count: total } };
  }

  /** Cursor-based paginated list (PUBLIC SAFE). GET /cursor */
  @Get('cursor')
  async cursorPaginate(@Query() query: Record<string, string>) {
    const cursor = query['cursor'];
    const limit = query['limit'] ?? '10';
    const sortBy = query['sortBy'] ?? 'createdAt';
    const sortOrder = query['sortOrder'] ?? 'desc';
    const populate = query['populate'];

    const safeSortBy = this.validateSortBy(sortBy);

    const options: CursorPaginationOptions = {
      ...(cursor !== undefined && { cursor: String(cursor) }),
      limit: Math.min(parseInt(limit, 10) || 10, 100),
      sortBy: safeSortBy,
      sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
    };

    const filter = stripPaginationParamsMongo(query as QueryParams);
    const populateFields = safeJsonParse<string[]>(populate, []);

    const result = await this.service.paginateCursorPublic(options, filter, populateFields);
    return { success: true, ...result };
  }

  /**
   * Find by ID (PUBLIC SAFE).
   * GET /:id
   *
   * NOTE: This wildcard route MUST be declared after all static GET routes
   * (meta, paginated, query, one, count, cursor) to prevent route shadowing.
   */
  @Get(':id')
  async findById(@Param('id') id: string, @Query('populate') populate?: string) {
    const populateFields = safeJsonParse<string[]>(populate, []);
    const data = await this.service.findByIdPublic(id, populateFields);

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
      const { populate, ...docData } = body;
      const populateFields = safeJsonParse<string[]>(populate, []);
      const data = await this.service.updateById(id, docData as UpdateQuery<T>, populateFields);

      if (!data) {
        throw new NotFoundError('Resource');
      }

      return { success: true, data };
    } catch (error: unknown) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Resource already exists');
      }
      throw error;
    }
  }

  /**
   * Delete by ID.
   * DELETE /:id
   */
  @Delete(':id')
  async deleteById(@Param('id') id: string) {
    const data = await this.service.deleteById(id);

    if (!data) {
      throw new NotFoundError('Resource');
    }

    return { success: true, message: 'Resource deleted successfully' };
  }

  /**
   * Find multiple documents by IDs (PUBLIC SAFE).
   * POST /by-ids
   */
  @Post('by-ids')
  async findByIds(@Body() body: { ids: string[]; populate?: string[] }) {
    const { ids, populate } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      throw ApiError.badRequest('ids must be a non-empty array');
    }

    const safeIds = ids.slice(0, 100);
    const populateFields = Array.isArray(populate) ? populate : [];

    const data = await this.service.findByIdsPublic(safeIds, populateFields);
    return { success: true, data };
  }
}
