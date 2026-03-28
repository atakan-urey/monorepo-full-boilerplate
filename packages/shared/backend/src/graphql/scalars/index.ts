/**
 * GraphQL Custom Scalars
 *
 * Custom scalar type definitions and resolvers.
 *
 * @example
 * ```typescript
 * import { scalars, scalarTypeDefs } from '@boilerplate/shared-backend/graphql';
 *
 * const typeDefs = gql`
 *   ${scalarTypeDefs}
 *
 *   type User {
 *     id: UUID!
 *     email: EmailAddress!
 *     createdAt: DateTime!
 *   }
 * `;
 *
 * const resolvers = {
 *   ...scalars,
 *   // ... other resolvers
 * };
 * ```
 */

import { GraphQLScalarType, Kind } from 'graphql';

// Local type for AST nodes (graphql is an optional peer dependency)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ASTNode = any;

// ============================================
// DateTime Scalar
// ============================================

/**
 * DateTime scalar - ISO 8601 date-time string
 */
export const DateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'ISO 8601 date-time string',
  serialize(value: unknown): string {
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (typeof value === 'string' || typeof value === 'number') {
      return new Date(value).toISOString();
    }
    throw new Error('DateTime cannot represent non-date value');
  },
  parseValue(value: unknown): Date {
    if (typeof value === 'string' || typeof value === 'number') {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        throw new Error('Invalid DateTime format');
      }
      return date;
    }
    throw new Error('DateTime must be a string or number');
  },
  parseLiteral(ast: ASTNode): Date {
    if (ast.kind === Kind.STRING || ast.kind === Kind.INT) {
      const value = ast.kind === Kind.STRING ? ast.value : parseInt(ast.value, 10);
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        throw new Error('Invalid DateTime format');
      }
      return date;
    }
    throw new Error('DateTime must be a string or integer');
  },
});

// ============================================
// Date Scalar
// ============================================

/**
 * Date scalar - YYYY-MM-DD format
 */
export const DateScalar = new GraphQLScalarType({
  name: 'Date',
  description: 'Date in YYYY-MM-DD format',
  serialize(value: unknown): string {
    if (value instanceof Date) {
      const parts = value.toISOString().split('T');
      return parts[0] as string;
    }
    if (typeof value === 'string') {
      const parts = value.split('T');
      return parts[0] as string;
    }
    throw new Error('Date cannot represent non-date value');
  },
  parseValue(value: unknown): Date {
    if (typeof value === 'string') {
      const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) {
        throw new Error('Date must be in YYYY-MM-DD format');
      }
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        throw new Error('Invalid Date');
      }
      return date;
    }
    throw new Error('Date must be a string');
  },
  parseLiteral(ast: ASTNode): Date {
    if (ast.kind === Kind.STRING) {
      const match = ast.value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) {
        throw new Error('Date must be in YYYY-MM-DD format');
      }
      return new Date(ast.value);
    }
    throw new Error('Date must be a string');
  },
});

// ============================================
// JSON Scalar
// ============================================

/**
 * JSON scalar - arbitrary JSON value
 */
export const JSONScalar = new GraphQLScalarType({
  name: 'JSON',
  description: 'Arbitrary JSON value',
  serialize(value: unknown): unknown {
    return value;
  },
  parseValue(value: unknown): unknown {
    return value;
  },
  parseLiteral(ast: ASTNode): unknown {
    switch (ast.kind) {
      case Kind.STRING:
        try {
          return JSON.parse(ast.value);
        } catch {
          return ast.value;
        }
      case Kind.INT:
        return parseInt(ast.value, 10);
      case Kind.FLOAT:
        return parseFloat(ast.value);
      case Kind.BOOLEAN:
        return ast.value;
      case Kind.NULL:
        return null;
      case Kind.LIST:
        return ast.values.map((v: ASTNode) => JSONScalar.parseLiteral(v, {}));
      case Kind.OBJECT:
        return ast.fields.reduce(
          (acc: Record<string, unknown>, field: ASTNode) => {
            acc[field.name.value] = JSONScalar.parseLiteral(field.value, {});
            return acc;
          },
          {} as Record<string, unknown>,
        );
      default:
        return null;
    }
  },
});

// ============================================
// UUID Scalar
// ============================================

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * UUID scalar - RFC 4122 UUID
 */
export const UUIDScalar = new GraphQLScalarType({
  name: 'UUID',
  description: 'RFC 4122 UUID',
  serialize(value: unknown): string {
    if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
      throw new Error('UUID must be a valid UUID string');
    }
    return value.toLowerCase();
  },
  parseValue(value: unknown): string {
    if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
      throw new Error('UUID must be a valid UUID string');
    }
    return value.toLowerCase();
  },
  parseLiteral(ast: ASTNode): string {
    if (ast.kind !== Kind.STRING || !UUID_REGEX.test(ast.value)) {
      throw new Error('UUID must be a valid UUID string');
    }
    return ast.value.toLowerCase();
  },
});

// ============================================
// Email Scalar
// ============================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * EmailAddress scalar - valid email address
 */
export const EmailAddressScalar = new GraphQLScalarType({
  name: 'EmailAddress',
  description: 'Valid email address',
  serialize(value: unknown): string {
    if (typeof value !== 'string' || !EMAIL_REGEX.test(value)) {
      throw new Error('Invalid email address');
    }
    return value.toLowerCase();
  },
  parseValue(value: unknown): string {
    if (typeof value !== 'string' || !EMAIL_REGEX.test(value)) {
      throw new Error('Invalid email address');
    }
    return value.toLowerCase();
  },
  parseLiteral(ast: ASTNode): string {
    if (ast.kind !== Kind.STRING || !EMAIL_REGEX.test(ast.value)) {
      throw new Error('Invalid email address');
    }
    return ast.value.toLowerCase();
  },
});

// ============================================
// URL Scalar
// ============================================

/**
 * URL scalar - valid URL
 */
export const URLScalar = new GraphQLScalarType({
  name: 'URL',
  description: 'Valid URL',
  serialize(value: unknown): string {
    if (typeof value !== 'string') {
      throw new Error('URL must be a string');
    }
    try {
      new URL(value);
      return value;
    } catch {
      throw new Error('Invalid URL');
    }
  },
  parseValue(value: unknown): string {
    if (typeof value !== 'string') {
      throw new Error('URL must be a string');
    }
    try {
      new URL(value);
      return value;
    } catch {
      throw new Error('Invalid URL');
    }
  },
  parseLiteral(ast: ASTNode): string {
    if (ast.kind !== Kind.STRING) {
      throw new Error('URL must be a string');
    }
    try {
      new URL(ast.value);
      return ast.value;
    } catch {
      throw new Error('Invalid URL');
    }
  },
});

// ============================================
// Positive Int Scalar
// ============================================

/**
 * PositiveInt scalar - integer > 0
 */
export const PositiveIntScalar = new GraphQLScalarType({
  name: 'PositiveInt',
  description: 'Integer greater than 0',
  serialize(value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
      throw new Error('PositiveInt must be a positive integer');
    }
    return value;
  },
  parseValue(value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
      throw new Error('PositiveInt must be a positive integer');
    }
    return value;
  },
  parseLiteral(ast: ASTNode): number {
    if (ast.kind !== Kind.INT) {
      throw new Error('PositiveInt must be an integer');
    }
    const value = parseInt(ast.value, 10);
    if (value <= 0) {
      throw new Error('PositiveInt must be greater than 0');
    }
    return value;
  },
});

// ============================================
// Non-Negative Int Scalar
// ============================================

/**
 * NonNegativeInt scalar - integer >= 0
 */
export const NonNegativeIntScalar = new GraphQLScalarType({
  name: 'NonNegativeInt',
  description: 'Integer greater than or equal to 0',
  serialize(value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Error('NonNegativeInt must be a non-negative integer');
    }
    return value;
  },
  parseValue(value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Error('NonNegativeInt must be a non-negative integer');
    }
    return value;
  },
  parseLiteral(ast: ASTNode): number {
    if (ast.kind !== Kind.INT) {
      throw new Error('NonNegativeInt must be an integer');
    }
    const value = parseInt(ast.value, 10);
    if (value < 0) {
      throw new Error('NonNegativeInt must be >= 0');
    }
    return value;
  },
});

// ============================================
// Exports
// ============================================

/**
 * All custom scalar resolvers
 */
export const scalars = {
  DateTime: DateTimeScalar,
  Date: DateScalar,
  JSON: JSONScalar,
  UUID: UUIDScalar,
  EmailAddress: EmailAddressScalar,
  URL: URLScalar,
  PositiveInt: PositiveIntScalar,
  NonNegativeInt: NonNegativeIntScalar,
};

/**
 * Scalar type definitions for SDL
 */
export const scalarTypeDefs = `
  scalar DateTime
  scalar Date
  scalar JSON
  scalar UUID
  scalar EmailAddress
  scalar URL
  scalar PositiveInt
  scalar NonNegativeInt
`;

// Local type for GraphQLScalarType (graphql is an optional peer dependency)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GraphQLScalarTypeLocal = any;

/**
 * Get scalar by name
 */
export function getScalar(name: string): GraphQLScalarTypeLocal | undefined {
  return scalars[name as keyof typeof scalars];
}
