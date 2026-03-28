import mongoose, { Document, Model, FilterQuery, UpdateQuery, PopulateOptions } from 'mongoose';
import {
  PaginationOptions,
  PaginatedResult,
  PopulateFields,
  PopulateOption,
  CursorPaginationOptions,
  CursorPaginatedResponse,
  AggregateFunction,
  GroupByResult,
} from './types';
import { toMongoFilter } from './advanced-filters';

/**
 * Escape regex special characters for safe search
 */
const escapeRegex = (str: string): string => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Base Service for MongoDB (Mongoose)
 * Provides CRUD operations with pagination, populate, and Turkish collation support
 */
export class BaseMongoService<T extends Document> {
  protected model: Model<T>;
  protected populateFields?: PopulateFields;
  protected searchableFields: string[];

  constructor(
    model: Model<T>,
    options?: {
      populateFields?: PopulateFields;
      searchableFields?: string[];
    },
  ) {
    this.model = model;
    if (options?.populateFields) {
      this.populateFields = options.populateFields;
    }
    this.searchableFields = options?.searchableFields || [];
  }

  /**
   * Build populate options from field names
   * @param populates - Field names to populate
   * @param publicOnly - If true, only returns fields marked as public: true (for API endpoints)
   */
  protected buildPopulateOptions(
    populates?: string[],
    publicOnly: boolean = false,
  ): PopulateOption[] {
    if (!populates?.length || !this.populateFields) return [];

    return populates
      .map((field) => this.populateFields![field])
      .filter((option): option is PopulateOption => {
        if (option === undefined) return false;
        // If publicOnly mode, only allow fields explicitly marked as public
        if (publicOnly && option.public !== true) return false;
        return true;
      });
  }

  /**
   * Create a new document
   */
  async create(data: Partial<T>, populateFields?: string[]): Promise<T> {
    const created = await this.model.create(data);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      return this.model.populate(created, populateOptions as PopulateOptions[]);
    }

    return created;
  }

  /**
   * Create multiple documents
   */
  async createMany(data: Partial<T>[]): Promise<T[]> {
    return this.model.insertMany(data as any[]) as unknown as T[];
  }

  /**
   * Find all documents with optional filter and populate
   */
  async findAll(filter: FilterQuery<T> = {}, populateFields?: string[]): Promise<T[]> {
    const query = this.model.find(filter);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Find one document
   */
  async findOne(filter: FilterQuery<T>, populateFields?: string[]): Promise<T | null> {
    const query = this.model.findOne(filter);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Find by ID
   */
  async findById(id: string, populateFields?: string[]): Promise<T | null> {
    const query = this.model.findById(id);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Update by ID
   */
  async updateById(id: string, data: UpdateQuery<T>, populateFields?: string[]): Promise<T | null> {
    const query = this.model.findByIdAndUpdate(id, data, { new: true });

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Update by query
   */
  async updateByQuery(
    filter: FilterQuery<T>,
    data: UpdateQuery<T>,
    populateFields?: string[],
  ): Promise<T | null> {
    const query = this.model.findOneAndUpdate(filter, data, { new: true });

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Update many documents
   */
  async updateMany(filter: FilterQuery<T>, data: UpdateQuery<T>) {
    return this.model.updateMany(filter, data);
  }

  /**
   * Delete by ID
   */
  async deleteById(id: string): Promise<T | null> {
    return this.model.findByIdAndDelete(id);
  }

  /**
   * Delete by query
   */
  async deleteByQuery(filter: FilterQuery<T>): Promise<T | null> {
    return this.model.findOneAndDelete(filter);
  }

  /**
   * Delete many documents
   */
  async deleteMany(filter: FilterQuery<T>) {
    return this.model.deleteMany(filter);
  }

  /**
   * Count documents
   */
  async count(filter: FilterQuery<T> = {}): Promise<number> {
    return this.model.countDocuments(filter);
  }

  /**
   * Check if document exists
   */
  async exists(filter: FilterQuery<T>): Promise<boolean> {
    const result = await this.model.exists(filter);
    return result !== null;
  }

  /**
   * Paginated list with search, sorting, and Turkish collation
   */
  async paginate(
    options: PaginationOptions,
    filter: FilterQuery<T> = {},
  ): Promise<PaginatedResult<T>> {
    const {
      page = 1,
      limit = 10,
      search = '',
      searchFields = [],
      sortBy = 'createdAt',
      sortOrder = 'desc',
      populate = [],
    } = options;

    // Build search query
    const fieldsToSearch = searchFields.length > 0 ? searchFields : this.searchableFields;
    const searchQuery: FilterQuery<T> = { ...filter };

    if (search && fieldsToSearch.length > 0) {
      const escapedSearch = escapeRegex(search);
      searchQuery.$or = fieldsToSearch.map((field) => ({
        $or: [
          { [field]: { $regex: escapedSearch.toLowerCase(), $options: 'i' } },
          { [field]: { $regex: escapedSearch.toUpperCase(), $options: 'i' } },
        ],
      })) as any;
    }

    // Apply advanced filters
    if (options.advancedFilters && options.advancedFilters.length > 0) {
      const advancedFilter = toMongoFilter<T>(options.advancedFilters);
      Object.assign(searchQuery, advancedFilter);
    }

    // Get total count
    const total = await this.model.countDocuments(searchQuery);
    const totalPages = Math.ceil(total / limit);

    // Validate page number
    const validPage = page > totalPages && total > 0 ? 1 : page;
    const skip = (validPage - 1) * limit;

    // Build query with Turkish collation
    const query = this.model
      .find(searchQuery)
      .collation({ locale: 'en', strength: 2, numericOrdering: true })
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip(skip)
      .limit(limit);

    // Apply field selection
    if (options.fields && options.fields.length > 0) {
      query.select(options.fields.join(' '));
    }

    // Apply populate
    if (populate.length) {
      const populateOptions = this.buildPopulateOptions(populate);
      query.populate(populateOptions as PopulateOptions[]);
    }

    const data = await query.exec();

    return {
      data,
      total,
      page: validPage,
      limit,
      totalPages,
      hasNextPage: validPage < totalPages,
      hasPreviousPage: validPage > 1,
    };
  }

  /**
   * Aggregate pipeline
   */
  async aggregate<R = any>(pipeline: mongoose.PipelineStage[]): Promise<R[]> {
    return this.model.aggregate(pipeline);
  }

  // ============================================
  // Feature 1: Transaction Support
  // ============================================

  /**
   * Execute a callback within a MongoDB transaction.
   * Requires a replica set to be configured.
   */
  async withTransaction<R>(callback: (session: mongoose.ClientSession) => Promise<R>): Promise<R> {
    const session = await mongoose.startSession();
    try {
      let result!: R;
      await session.withTransaction(async () => {
        result = await callback(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }

  // ============================================
  // Feature 3: findOrCreate
  // ============================================

  /**
   * Find an existing document or create a new one if not found.
   * Returns the document and a flag indicating whether it was created.
   */
  async findOrCreate(
    filter: FilterQuery<T>,
    createData: Partial<T>,
    populateFields?: string[],
  ): Promise<{ entity: T; created: boolean }> {
    const existing = await this.model.findOne(filter).exec();

    if (existing) {
      if (populateFields?.length) {
        const populateOptions = this.buildPopulateOptions(populateFields);
        await existing.populate(populateOptions as PopulateOptions[]);
      }
      return { entity: existing, created: false };
    }

    const created = await this.model.create(createData);
    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      return {
        entity: await this.model.populate(created, populateOptions as PopulateOptions[]),
        created: true,
      };
    }
    return { entity: created, created: true };
  }

  // ============================================
  // Feature 4: Cursor-based Pagination
  // ============================================

  /**
   * Cursor-based pagination for infinite scroll / real-time feeds.
   * Uses forward-only cursor strategy.
   *
   * Note: For best results, use a unique or near-unique sort field.
   */
  async paginateCursor(
    options: CursorPaginationOptions,
    filter: FilterQuery<T> = {},
    populateFields?: string[],
  ): Promise<CursorPaginatedResponse<T>> {
    const { cursor, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;

    const cursorFilter: FilterQuery<T> = { ...filter };

    if (cursor) {
      const cursorOp = sortOrder === 'asc' ? '$gt' : '$lt';
      (cursorFilter as Record<string, unknown>)[sortBy] = { [cursorOp]: cursor };
    }

    const mongoQuery = this.model
      .find(cursorFilter)
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .limit(limit + 1);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      mongoQuery.populate(populateOptions as PopulateOptions[]);
    }

    const results = await mongoQuery.exec();
    const hasMore = results.length > limit;
    const data = hasMore ? results.slice(0, limit) : results;

    const lastItem = data.length > 0 ? data[data.length - 1] : undefined;
    const nextCursor =
      hasMore && lastItem ? String((lastItem as unknown as Record<string, unknown>)[sortBy]) : null;
    const nextCursorId =
      hasMore && lastItem ? String((lastItem as unknown as Record<string, unknown>)['_id']) : null;

    return { data, nextCursor, nextCursorId, hasMore };
  }

  // ============================================
  // Feature 6: Select Fields
  // ============================================

  /** Find all documents returning only specified fields */
  async findAllWithFields(
    fields: string[],
    filter: FilterQuery<T> = {},
    populateFields?: string[],
  ): Promise<Partial<T>[]> {
    const query = this.model.find(filter).select(fields.join(' '));

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.lean().exec() as Promise<Partial<T>[]>;
  }

  // ============================================
  // Feature 8: findByIds
  // ============================================

  /** Find multiple documents by an array of IDs */
  async findByIds(ids: string[], populateFields?: string[]): Promise<T[]> {
    const query = this.model.find({ _id: { $in: ids } } as FilterQuery<T>);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  // ============================================
  // Feature 9: Distinct / GroupBy
  // ============================================

  /** Get distinct values of a field */
  async distinct(field: string, filter: FilterQuery<T> = {}): Promise<unknown[]> {
    return this.model.distinct(field, filter).exec();
  }

  /** Group by a field with optional aggregation */
  async groupBy(
    field: string,
    aggregateField?: string,
    aggregateFunction: AggregateFunction = 'count',
  ): Promise<GroupByResult[]> {
    const groupId = `$${field}`;
    const aggField = aggregateField ? `$${aggregateField}` : undefined;

    const accumulators: Record<string, unknown> = {};
    if (aggField) {
      switch (aggregateFunction) {
        case 'count':
          accumulators['value'] = { $sum: 1 };
          break;
        case 'sum':
          accumulators['value'] = { $sum: aggField };
          break;
        case 'avg':
          accumulators['value'] = { $avg: aggField };
          break;
        case 'min':
          accumulators['value'] = { $min: aggField };
          break;
        case 'max':
          accumulators['value'] = { $max: aggField };
          break;
      }
    } else {
      accumulators['value'] = { $sum: 1 };
    }

    const results = await this.aggregate<{ group: unknown; value: number }>([
      { $group: { _id: groupId, ...accumulators } as any },
      { $project: { _id: 0, group: '$_id', value: 1 } },
      { $sort: { value: -1 as const } },
    ]);

    return results.map((r) => ({
      group: String(r['group']),
      value: Number(r['value']),
    }));
  }

  // ============================================
  // Public API Safe Methods
  // ============================================
  // These methods only allow populate fields marked as public: true
  // Use these in controllers that accept user input for populate fields

  /**
   * Find by ID with public-only populate fields.
   * Safe for use in public API endpoints where populate fields come from user input.
   */
  async findByIdPublic(id: string, populateFields?: string[]): Promise<T | null> {
    const query = this.model.findById(id);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Find one with public-only populate fields.
   * Safe for use in public API endpoints where populate fields come from user input.
   */
  async findOnePublic(filter: FilterQuery<T>, populateFields?: string[]): Promise<T | null> {
    const query = this.model.findOne(filter);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Find all with public-only populate fields.
   * Safe for use in public API endpoints where populate fields come from user input.
   */
  async findAllPublic(filter: FilterQuery<T> = {}, populateFields?: string[]): Promise<T[]> {
    const query = this.model.find(filter);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }

  /**
   * Paginated list with public-only populate fields.
   * Safe for use in public API endpoints where populate fields come from user input.
   */
  async paginatePublic(
    options: PaginationOptions,
    filter: FilterQuery<T> = {},
  ): Promise<PaginatedResult<T>> {
    const {
      page = 1,
      limit = 10,
      search = '',
      searchFields = [],
      sortBy = 'createdAt',
      sortOrder = 'desc',
      populate = [],
    } = options;

    // Build search query
    const fieldsToSearch = searchFields.length > 0 ? searchFields : this.searchableFields;
    const searchQuery: FilterQuery<T> = { ...filter };

    if (search && fieldsToSearch.length > 0) {
      const escapedSearch = escapeRegex(search);
      searchQuery.$or = fieldsToSearch.map((field) => ({
        $or: [
          { [field]: { $regex: escapedSearch.toLowerCase(), $options: 'i' } },
          { [field]: { $regex: escapedSearch.toUpperCase(), $options: 'i' } },
        ],
      })) as any;
    }

    // Apply advanced filters
    if (options.advancedFilters && options.advancedFilters.length > 0) {
      const advancedFilter = toMongoFilter<T>(options.advancedFilters);
      Object.assign(searchQuery, advancedFilter);
    }

    // Get total count
    const total = await this.model.countDocuments(searchQuery);
    const totalPages = Math.ceil(total / limit);

    // Validate page number
    const validPage = page > totalPages && total > 0 ? 1 : page;
    const skip = (validPage - 1) * limit;

    // Build query with Turkish collation
    const query = this.model
      .find(searchQuery)
      .collation({ locale: 'en', strength: 2, numericOrdering: true })
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip(skip)
      .limit(limit);

    // Apply field selection
    if (options.fields && options.fields.length > 0) {
      query.select(options.fields.join(' '));
    }

    // Apply populate (PUBLIC ONLY)
    if (populate.length) {
      const populateOptions = this.buildPopulateOptions(populate, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    const data = await query.exec();

    return {
      data,
      total,
      page: validPage,
      limit,
      totalPages,
      hasNextPage: validPage < totalPages,
      hasPreviousPage: validPage > 1,
    };
  }

  /**
   * Get list of public populate field names.
   * Useful for documentation or validation in controllers.
   */
  getPublicPopulateFields(): string[] {
    if (!this.populateFields) return [];
    return Object.entries(this.populateFields)
      .filter(([_, option]) => option.public === true)
      .map(([key]) => key);
  }

  /**
   * Cursor-based pagination with public-only populate fields.
   * Safe for use in public API endpoints where populate fields come from user input.
   */
  async paginateCursorPublic(
    options: CursorPaginationOptions,
    filter: FilterQuery<T> = {},
    populateFields?: string[],
  ): Promise<CursorPaginatedResponse<T>> {
    const { cursor, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;

    const cursorFilter: FilterQuery<T> = { ...filter };

    if (cursor) {
      const cursorOp = sortOrder === 'asc' ? '$gt' : '$lt';
      (cursorFilter as Record<string, unknown>)[sortBy] = { [cursorOp]: cursor };
    }

    const mongoQuery = this.model
      .find(cursorFilter)
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .limit(limit + 1);

    // Apply public-only populate
    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      mongoQuery.populate(populateOptions as PopulateOptions[]);
    }

    const results = await mongoQuery.exec();
    const hasMore = results.length > limit;
    const data = hasMore ? results.slice(0, limit) : results;

    const lastItem = data.length > 0 ? data[data.length - 1] : undefined;
    const nextCursor =
      hasMore && lastItem ? String((lastItem as unknown as Record<string, unknown>)[sortBy]) : null;
    const nextCursorId =
      hasMore && lastItem ? String((lastItem as unknown as Record<string, unknown>)['_id']) : null;

    return { data, nextCursor, nextCursorId, hasMore };
  }

  /**
   * Find multiple documents by IDs with public-only populate fields.
   * Safe for use in public API endpoints where populate fields come from user input.
   */
  async findByIdsPublic(ids: string[], populateFields?: string[]): Promise<T[]> {
    const query = this.model.find({ _id: { $in: ids } } as FilterQuery<T>);

    if (populateFields?.length) {
      const populateOptions = this.buildPopulateOptions(populateFields, true);
      query.populate(populateOptions as PopulateOptions[]);
    }

    return query.exec();
  }
}
