/**
 * Base Types for Services and Controllers
 */

// Pagination options
export interface PaginationOptions {
  page: number;
  limit: number;
  search?: string;
  searchFields?: string[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  populate?: string[];
  /** When true and fullTextSearchConfig is set, uses tsvector instead of ILIKE */
  useFullTextSearch?: boolean;
  /** Select specific fields to return */
  fields?: string[] | undefined;
  /** Advanced filter conditions */
  advancedFilters?: AdvancedFilterCondition[] | undefined;
}

// Paginated response
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Populate option for MongoDB
export interface PopulateOption {
  path: string;
  select?: string;
  match?: Record<string, unknown>;
  model?: string;
  populate?: PopulateOption | PopulateOption[];
  perDocumentLimit?: number;
  strictPopulate?: boolean;
  justOne?: boolean;
  /**
   * Whether this populate is safe for public API access.
   * When true, can be requested via public endpoints.
   * When false/undefined, only available for internal service calls.
   *
   * @example
   * populateFields: {
   *   profile: { path: "profile", public: true },      // API can request
   *   adminNotes: { path: "adminNotes" },              // Internal only
   * }
   */
  public?: boolean;
}

// Populate fields map
export interface PopulateFields {
  [key: string]: PopulateOption;
}

// Query params from request
export interface QueryParams {
  page?: string | number;
  limit?: string | number;
  search?: string;
  searchFields?: string;
  sortBy?: string;
  sortOrder?: string;
  populate?: string;
  [key: string]: unknown;
}

// Base filter type
export type BaseFilter<T> = Partial<T> & {
  createdAt?: Date | { $gte?: Date; $lte?: Date };
  updatedAt?: Date | { $gte?: Date; $lte?: Date };
};

// ============================================
// Advanced Filter Types
// ============================================

/** Supported filter operators for advanced query parsing */
export type FilterOperator =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'nin'
  | 'like'
  | 'between';

/** A single advanced filter condition */
export interface AdvancedFilterCondition {
  field: string;
  operator: FilterOperator;
  value: unknown;
}

/** Parsed advanced filters from query parameters */
export interface ParsedAdvancedFilters {
  conditions: AdvancedFilterCondition[];
}

// ============================================
// Cursor Pagination Types
// ============================================

/** Cursor pagination options for services */
export interface CursorPaginationOptions {
  cursor?: string | undefined;
  /** ID tiebreaker for non-unique sort fields (used with cursor) */
  cursorId?: string | undefined;
  limit: number;
  sortBy?: string | undefined;
  sortOrder?: 'asc' | 'desc' | undefined;
}

/** Cursor pagination response from services */
export interface CursorPaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  /** ID tiebreaker for the next cursor position (used with nextCursor) */
  nextCursorId: string | null;
  hasMore: boolean;
}

// ============================================
// Aggregate / GroupBy Types
// ============================================

/** Supported aggregate functions */
export type AggregateFunction = 'count' | 'sum' | 'avg' | 'min' | 'max';

/** GroupBy result item */
export interface GroupByResult {
  group: string;
  value: number;
}
