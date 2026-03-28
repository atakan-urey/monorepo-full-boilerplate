import {
  MoreThan,
  MoreThanOrEqual,
  LessThan,
  LessThanOrEqual,
  In,
  Not,
  Like,
  Between,
  Equal,
  FindOptionsWhere,
  ObjectLiteral,
} from 'typeorm';
import type { FilterQuery } from 'mongoose';
import type { AdvancedFilterCondition, ParsedAdvancedFilters, FilterOperator } from './types';

/**
 * Check if a string represents a numeric value
 */
function isNumericString(str: string): boolean {
  return !isNaN(Number(str)) && str.trim() !== '';
}

/**
 * Parse query parameters with bracket-notation operators into filter conditions.
 *
 * Supports patterns like:
 *   ?price[gte]=10&price[lte]=100&status[in]=active,pending&name[like]=john
 *
 * @example
 * ```typescript
 * const filters = parseAdvancedFilters({
 *   'price[gte]': '10',
 *   'price[lte]': '100',
 *   'status[in]': 'active,pending',
 *   'name[like]': 'john',
 *   'createdAt[between]': '2024-01-01,2024-12-31',
 * });
 * ```
 */
export function parseAdvancedFilters(query: Record<string, unknown>): ParsedAdvancedFilters {
  const conditions: AdvancedFilterCondition[] = [];
  const operatorRegex = /^(.+)\[(eq|ne|gt|gte|lt|lte|in|nin|like|between)\]$/;

  for (const [key, rawValue] of Object.entries(query)) {
    if (rawValue === undefined || rawValue === null) continue;

    const match = operatorRegex.exec(key);
    if (!match) continue;

    const field = match[1]!;
    const operator = match[2]! as FilterOperator;
    const value = String(rawValue);

    let parsedValue: unknown;

    switch (operator) {
      case 'in':
      case 'nin':
        parsedValue = value.split(',').map((v) => v.trim());
        break;
      case 'between': {
        const parts = value.split(',').map((v) => v.trim());
        parsedValue = [parts[0], parts[1]];
        break;
      }
      default:
        parsedValue = isNumericString(value) ? Number(value) : value;
        break;
    }

    conditions.push({ field, operator, value: parsedValue });
  }

  return { conditions };
}

/**
 * Convert AdvancedFilterCondition[] to TypeORM FindOptionsWhere.
 * Uses TypeORM's operator functions (MoreThanOrEqual, In, Like, etc.)
 * which generate parameterized queries (safe from SQL injection).
 */
export function toTypeORMWhere<T extends ObjectLiteral>(
  conditions: AdvancedFilterCondition[],
): FindOptionsWhere<T> {
  const where: Record<string, unknown> = {};

  for (const condition of conditions) {
    const { field, operator, value } = condition;

    switch (operator) {
      case 'eq':
        where[field] = Equal(value);
        break;
      case 'ne':
        where[field] = Not(Equal(value));
        break;
      case 'gt':
        where[field] = MoreThan(value);
        break;
      case 'gte':
        where[field] = MoreThanOrEqual(value);
        break;
      case 'lt':
        where[field] = LessThan(value);
        break;
      case 'lte':
        where[field] = LessThanOrEqual(value);
        break;
      case 'in':
        where[field] = In(value as unknown[]);
        break;
      case 'nin':
        where[field] = Not(In(value as unknown[]));
        break;
      case 'like':
        where[field] = Like(`%${value}%`);
        break;
      case 'between': {
        const [low, high] = value as [unknown, unknown];
        where[field] = Between(low, high);
        break;
      }
    }
  }

  return where as FindOptionsWhere<T>;
}

/**
 * Convert AdvancedFilterCondition[] to Mongoose FilterQuery.
 * Uses MongoDB query operators ($gte, $in, $regex, etc.).
 */
export function toMongoFilter<T>(conditions: AdvancedFilterCondition[]): FilterQuery<T> {
  const filter: Record<string, unknown> = {};

  for (const condition of conditions) {
    const { field, operator, value } = condition;

    switch (operator) {
      case 'eq':
        filter[field] = value;
        break;
      case 'ne':
        filter[field] = { $ne: value };
        break;
      case 'gt':
        filter[field] = { $gt: value };
        break;
      case 'gte':
        filter[field] = { $gte: value };
        break;
      case 'lt':
        filter[field] = { $lt: value };
        break;
      case 'lte':
        filter[field] = { $lte: value };
        break;
      case 'in':
        filter[field] = { $in: value };
        break;
      case 'nin':
        filter[field] = { $nin: value };
        break;
      case 'like':
        filter[field] = { $regex: String(value), $options: 'i' };
        break;
      case 'between': {
        const [low, high] = value as [unknown, unknown];
        filter[field] = { $gte: low, $lte: high };
        break;
      }
    }
  }

  return filter as FilterQuery<T>;
}
