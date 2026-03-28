/**
 * GraphQL Directives
 *
 * Custom directives for authentication, rate limiting, and caching.
 * These directives require the graphql and @graphql-tools/utils peer dependencies.
 *
 * @example
 * ```typescript
 * import {
 *   authDirectiveTransformer,
 *   rateLimitDirectiveTransformer,
 *   directiveTypeDefs,
 * } from '@boilerplate/shared-backend/graphql';
 *
 * const typeDefs = gql`
 *   ${directiveTypeDefs}
 *
 *   type Query {
 *     me: User @auth
 *     adminData: Admin @auth(roles: ["admin"])
 *     publicData: Data @rateLimit(max: 100, window: 60)
 *   }
 * `;
 *
 * let schema = makeExecutableSchema({ typeDefs, resolvers });
 * schema = authDirectiveTransformer(schema);
 * schema = rateLimitDirectiveTransformer(schema, redisClient);
 * ```
 */

import type {
  GraphQLContext,
  AuthDirectiveOptions,
  RateLimitDirectiveOptions,
} from '@boilerplate/types';
import type Redis from 'ioredis';

// ============================================
// Local Types for optional peer dependencies
// ============================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GraphQLSchema = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FieldConfig = any;

// ============================================
// Directive Type Definitions
// ============================================

/**
 * SDL for all custom directives
 */
export const directiveTypeDefs = `
  directive @auth(
    roles: [String]
    permissions: [String]
    optional: Boolean = false
  ) on FIELD_DEFINITION | OBJECT

  directive @rateLimit(
    max: Int!
    window: Int!
    keyPrefix: String
  ) on FIELD_DEFINITION

  directive @cacheControl(
    maxAge: Int!
    scope: CacheControlScope = PUBLIC
  ) on FIELD_DEFINITION | OBJECT

  enum CacheControlScope {
    PUBLIC
    PRIVATE
  }

  directive @deprecated(
    reason: String = "No longer supported"
  ) on FIELD_DEFINITION | ENUM_VALUE

  directive @upper on FIELD_DEFINITION
  directive @lower on FIELD_DEFINITION
  directive @trim on FIELD_DEFINITION
`;

// ============================================
// Auth Directive
// ============================================

/**
 * Transform schema to add auth directive logic
 * Requires graphql and @graphql-tools/utils peer dependencies
 */
export async function authDirectiveTransformer(schema: GraphQLSchema): Promise<GraphQLSchema> {
  const { GraphQLError, defaultFieldResolver } = await import('graphql');
  const { mapSchema, getDirective, MapperKind } = await import('@graphql-tools/utils');

  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig: FieldConfig) => {
      const authDirective = getDirective(schema, fieldConfig, 'auth')?.[0] as
        | AuthDirectiveOptions
        | undefined;

      if (authDirective) {
        const { resolve = defaultFieldResolver } = fieldConfig;
        const { roles, permissions, optional } = authDirective;

        fieldConfig.resolve = async function (
          source: unknown,
          args: unknown,
          context: GraphQLContext,
          info: unknown,
        ) {
          // Check authentication
          if (!context.user) {
            if (optional) {
              return resolve(source, args, context, info);
            }
            throw new GraphQLError('Authentication required', {
              extensions: { code: 'UNAUTHENTICATED' },
            });
          }

          // Check roles
          if (roles && roles.length > 0) {
            const userRole = context.user.role;
            if (!userRole || !roles.includes(userRole)) {
              throw new GraphQLError('Insufficient permissions', {
                extensions: { code: 'FORBIDDEN', requiredRoles: roles },
              });
            }
          }

          // Check permissions
          if (permissions && permissions.length > 0) {
            const userPermissions = context.user.permissions || [];
            const hasAllPermissions = permissions.every((p) => userPermissions.includes(p));
            if (!hasAllPermissions) {
              throw new GraphQLError('Insufficient permissions', {
                extensions: { code: 'FORBIDDEN', requiredPermissions: permissions },
              });
            }
          }

          return resolve(source, args, context, info);
        };
      }

      return fieldConfig;
    },
  });
}

// ============================================
// Rate Limit Directive
// ============================================

/**
 * Transform schema to add rate limit directive logic
 * Requires graphql and @graphql-tools/utils peer dependencies
 */
export async function rateLimitDirectiveTransformer(
  schema: GraphQLSchema,
  redis: Redis,
): Promise<GraphQLSchema> {
  const { GraphQLError, defaultFieldResolver } = await import('graphql');
  const { mapSchema, getDirective, MapperKind } = await import('@graphql-tools/utils');

  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig: FieldConfig) => {
      const rateLimitDirective = getDirective(schema, fieldConfig, 'rateLimit')?.[0] as
        | RateLimitDirectiveOptions
        | undefined;

      if (rateLimitDirective) {
        const { resolve = defaultFieldResolver } = fieldConfig;
        const { max, window, keyPrefix = 'gql_rl' } = rateLimitDirective;

        fieldConfig.resolve = async function (
          source: unknown,
          args: unknown,
          context: GraphQLContext,
          info: unknown,
        ) {
          const key = `${keyPrefix}:${context.user?.id || context.requestId || 'anonymous'}`;
          const current = await redis.incr(key);

          if (current === 1) {
            await redis.expire(key, window);
          }

          if (current > max) {
            const ttl = await redis.ttl(key);
            throw new GraphQLError('Rate limit exceeded', {
              extensions: {
                code: 'RATE_LIMITED',
                retryAfter: ttl,
                limit: max,
                window,
              },
            });
          }

          return resolve(source, args, context, info);
        };
      }

      return fieldConfig;
    },
  });
}

// ============================================
// String Transform Directives
// ============================================

/**
 * Transform schema to add @upper directive
 * Requires graphql and @graphql-tools/utils peer dependencies
 */
export async function upperDirectiveTransformer(schema: GraphQLSchema): Promise<GraphQLSchema> {
  const { defaultFieldResolver } = await import('graphql');
  const { mapSchema, getDirective, MapperKind } = await import('@graphql-tools/utils');

  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig: FieldConfig) => {
      const upperDirective = getDirective(schema, fieldConfig, 'upper')?.[0];

      if (upperDirective) {
        const { resolve = defaultFieldResolver } = fieldConfig;
        fieldConfig.resolve = async function (
          source: unknown,
          args: unknown,
          context: unknown,
          info: unknown,
        ) {
          const result = await resolve(source, args, context, info);
          if (typeof result === 'string') {
            return result.toUpperCase();
          }
          return result;
        };
      }

      return fieldConfig;
    },
  });
}

/**
 * Transform schema to add @lower directive
 * Requires graphql and @graphql-tools/utils peer dependencies
 */
export async function lowerDirectiveTransformer(schema: GraphQLSchema): Promise<GraphQLSchema> {
  const { defaultFieldResolver } = await import('graphql');
  const { mapSchema, getDirective, MapperKind } = await import('@graphql-tools/utils');

  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig: FieldConfig) => {
      const lowerDirective = getDirective(schema, fieldConfig, 'lower')?.[0];

      if (lowerDirective) {
        const { resolve = defaultFieldResolver } = fieldConfig;
        fieldConfig.resolve = async function (
          source: unknown,
          args: unknown,
          context: unknown,
          info: unknown,
        ) {
          const result = await resolve(source, args, context, info);
          if (typeof result === 'string') {
            return result.toLowerCase();
          }
          return result;
        };
      }

      return fieldConfig;
    },
  });
}

/**
 * Transform schema to add @trim directive
 * Requires graphql and @graphql-tools/utils peer dependencies
 */
export async function trimDirectiveTransformer(schema: GraphQLSchema): Promise<GraphQLSchema> {
  const { defaultFieldResolver } = await import('graphql');
  const { mapSchema, getDirective, MapperKind } = await import('@graphql-tools/utils');

  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig: FieldConfig) => {
      const trimDirective = getDirective(schema, fieldConfig, 'trim')?.[0];

      if (trimDirective) {
        const { resolve = defaultFieldResolver } = fieldConfig;
        fieldConfig.resolve = async function (
          source: unknown,
          args: unknown,
          context: unknown,
          info: unknown,
        ) {
          const result = await resolve(source, args, context, info);
          if (typeof result === 'string') {
            return result.trim();
          }
          return result;
        };
      }

      return fieldConfig;
    },
  });
}

// ============================================
// Combined Transformer
// ============================================

/**
 * Apply all directive transformers to a schema
 * Requires graphql and @graphql-tools/utils peer dependencies
 */
export async function applyAllDirectives(
  schema: GraphQLSchema,
  options: {
    redis?: Redis;
    enableAuth?: boolean;
    enableRateLimit?: boolean;
    enableStringTransforms?: boolean;
  } = {},
): Promise<GraphQLSchema> {
  let transformedSchema = schema;
  const {
    redis,
    enableAuth = true,
    enableRateLimit = true,
    enableStringTransforms = true,
  } = options;

  if (enableAuth) {
    transformedSchema = await authDirectiveTransformer(transformedSchema);
  }

  if (enableRateLimit && redis) {
    transformedSchema = await rateLimitDirectiveTransformer(transformedSchema, redis);
  }

  if (enableStringTransforms) {
    transformedSchema = await upperDirectiveTransformer(transformedSchema);
    transformedSchema = await lowerDirectiveTransformer(transformedSchema);
    transformedSchema = await trimDirectiveTransformer(transformedSchema);
  }

  return transformedSchema;
}

/**
 * Alias for backward compatibility
 * @deprecated Use applyAllDirectives instead
 */
export const applyDirectives = applyAllDirectives;
