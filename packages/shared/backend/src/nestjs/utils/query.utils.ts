/**
 * Query Validation Utilities
 *
 * Pure functions for validating and sanitizing query parameters.
 * Extracted from NestBaseController and NestBaseMongoController
 * to enable independent unit testing.
 */

import type { QueryParams } from '../../base/types';

/**
 * Validate a sortBy field against an allowed whitelist.
 * Returns the field if allowed, otherwise falls back to 'createdAt'.
 */
export function validateSortByField(sortBy: string, allowedFields: string[]): string {
  if (allowedFields.includes(sortBy)) {
    return sortBy;
  }
  return 'createdAt';
}

/**
 * Filter fields against an allowed whitelist.
 * Returns only fields present in the whitelist.
 * If allowedFields is empty, returns empty array (no restriction enforced here).
 */
export function filterAllowedFields(fields: string[], allowedFields: string[]): string[] {
  if (allowedFields.length === 0) {
    return [];
  }
  return fields.filter((f) => allowedFields.includes(f));
}

/**
 * Strip known pagination/cursor keys from query params and return the rest.
 * Used for TypeORM WHERE clause construction.
 */
export function stripPaginationParams(query: QueryParams): Record<string, unknown> {
  const {
    page: _page,
    limit: _limit,
    search: _search,
    searchFields: _searchFields,
    sortBy: _sortBy,
    sortOrder: _sortOrder,
    populate: _populate,
    relations: _relations,
    fields: _fields,
    cursor: _cursor,
    cursorId: _cursorId,
    ...rest
  } = query;
  void _page;
  void _limit;
  void _search;
  void _searchFields;
  void _sortBy;
  void _sortOrder;
  void _populate;
  void _relations;
  void _fields;
  void _cursor;
  void _cursorId;
  return rest;
}

/**
 * Strip known pagination/cursor keys and convert MongoDB-specific values.
 * Converts string booleans ("true"/"false") and preserves ObjectId strings.
 */
export function stripPaginationParamsMongo(query: QueryParams): Record<string, unknown> {
  const rest = stripPaginationParams(query);

  const parsed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (value === 'true') parsed[key] = true;
    else if (value === 'false') parsed[key] = false;
    else if (typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value)) {
      parsed[key] = value; // MongoDB ObjectId
    } else parsed[key] = value;
  }

  return parsed;
}

/**
 * Clamp a pagination page number to a minimum of 1.
 */
export function clampPage(value: string | undefined): number {
  return Math.max(1, parseInt(value ?? '1', 10) || 1);
}

/**
 * Clamp a pagination limit to max 100.
 */
export function clampLimit(value: string | undefined, maxLimit = 100): number {
  return Math.min(parseInt(value ?? '10', 10) || 10, maxLimit);
}

/**
 * Normalize sort order to 'asc' or 'desc'.
 */
export function normalizeSortOrder(value: string | undefined): 'asc' | 'desc' {
  return value === 'asc' ? 'asc' : 'desc';
}
