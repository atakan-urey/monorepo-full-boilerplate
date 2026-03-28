/**
 * Base Resolver
 *
 * Generic CRUD resolver factory for GraphQL, similar to BaseController pattern.
 *
 * @example
 * ```typescript
 * import { createCrudResolvers, createResolverFactory } from '@boilerplate/shared-backend/graphql';
 *
 * // Create resolvers for User entity
 * const { Query, Mutation } = createCrudResolvers({
 *   name: 'User',
 *   service: userService,
 *   typeDefs: {
 *     singular: 'User',
 *     plural: 'Users',
 *   },
 * });
 *
 * // Or use factory for custom resolvers
 * const resolvers = createResolverFactory({
 *   Query: {
 *     users: async (_, args, context) => {
 *       return userService.findAll(args);
 *     },
 *   },
 *   Mutation: {
 *     createUser: async (_, { input }, context) => {
 *       return userService.create(input);
 *     },
 *   },
 * });
 * ```
 */

import type {
  GraphQLContext,
  PaginationInput,
  SortInput,
  FilterInput,
  PaginatedResponse,
  MutationResponse,
} from '@boilerplate/types';

// ============================================
// Types
// ============================================

/**
 * Base service interface for CRUD operations
 */
export interface CrudService<T, CreateInput, UpdateInput> {
  findAll(options?: {
    pagination?: PaginationInput;
    sort?: SortInput[];
    filters?: FilterInput[];
    search?: string;
  }): Promise<PaginatedResponse<T>>;
  findById(id: string): Promise<T | null>;
  create(input: CreateInput): Promise<T>;
  update(id: string, input: UpdateInput): Promise<T>;
  delete(id: string): Promise<boolean>;
}

/**
 * Resolver configuration
 */
export interface CrudResolverConfig<T, CreateInput, UpdateInput> {
  /** Entity name (PascalCase) */
  name: string;
  /** Service instance */
  service: CrudService<T, CreateInput, UpdateInput>;
  /** Type definition names */
  typeDefs?: {
    singular?: string;
    plural?: string;
    createInput?: string;
    updateInput?: string;
  };
  /** Authorization options */
  auth?: {
    /** Roles required for read operations */
    readRoles?: string[];
    /** Roles required for write operations */
    writeRoles?: string[];
    /** Custom authorization function */
    authorize?: (context: GraphQLContext, operation: string, data?: unknown) => Promise<boolean>;
  };
  /** Field resolvers */
  fieldResolvers?: Record<string, unknown>;
  /** Hooks */
  hooks?: {
    beforeCreate?: (input: CreateInput, context: GraphQLContext) => Promise<CreateInput>;
    afterCreate?: (result: T, context: GraphQLContext) => Promise<void>;
    beforeUpdate?: (
      id: string,
      input: UpdateInput,
      context: GraphQLContext,
    ) => Promise<UpdateInput>;
    afterUpdate?: (result: T, context: GraphQLContext) => Promise<void>;
    beforeDelete?: (id: string, context: GraphQLContext) => Promise<void>;
    afterDelete?: (id: string, context: GraphQLContext) => Promise<void>;
  };
}

/**
 * Resolver function type
 */
export type ResolverFn<TResult = unknown, TArgs = Record<string, unknown>> = (
  parent: unknown,
  args: TArgs,
  context: GraphQLContext,
  info: unknown,
) => Promise<TResult> | TResult;

/**
 * Resolvers object type
 */
export type Resolvers = Record<string, Record<string, ResolverFn>>;

// ============================================
// CRUD Resolver Factory
// ============================================

/**
 * Create CRUD resolvers for an entity
 */
export function createCrudResolvers<T, CreateInput, UpdateInput>(
  config: CrudResolverConfig<T, CreateInput, UpdateInput>,
): Resolvers {
  const { name, service, typeDefs = {}, auth = {}, fieldResolvers = {}, hooks = {} } = config;

  const singular = typeDefs.singular || name;
  const plural = typeDefs.plural || `${name}s`;
  // These are reserved for future use in type generation
  const _createInputName = typeDefs.createInput || `Create${name}Input`;
  const _updateInputName = typeDefs.updateInput || `Update${name}Input`;
  void _createInputName;
  void _updateInputName;

  // Helper to check authorization
  const checkAuth = async (
    context: GraphQLContext,
    operation: 'read' | 'write',
    data?: unknown,
  ): Promise<void> => {
    if (auth.authorize) {
      const allowed = await auth.authorize(context, operation, data);
      if (!allowed) {
        throw new Error('Not authorized');
      }
      return;
    }

    const requiredRoles = operation === 'read' ? auth.readRoles : auth.writeRoles;
    if (requiredRoles && requiredRoles.length > 0) {
      if (!context.user) {
        throw new Error('Authentication required');
      }
      if (!context.user.role || !requiredRoles.includes(context.user.role)) {
        throw new Error('Insufficient permissions');
      }
    }
  };

  // Query resolvers - use explicit any to allow varied arg types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const queryResolvers: Record<string, ResolverFn<any, any>> = {
    // List all
    [`${plural.toLowerCase()}`]: async (
      _parent,
      args: {
        pagination?: PaginationInput;
        sort?: SortInput[];
        filters?: FilterInput[];
        search?: string;
      },
      context,
    ): Promise<PaginatedResponse<T>> => {
      await checkAuth(context, 'read');
      return service.findAll(args);
    },

    // Get by ID
    [`${singular.toLowerCase()}`]: async (
      _parent,
      args: { id: string },
      context,
    ): Promise<T | null> => {
      await checkAuth(context, 'read');
      return service.findById(args.id);
    },
  };

  // Mutation resolvers - use explicit any to allow varied arg types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mutationResolvers: Record<string, ResolverFn<any, any>> = {
    // Create
    [`create${singular}`]: async (
      _parent,
      args: { input: CreateInput },
      context,
    ): Promise<MutationResponse<T>> => {
      try {
        await checkAuth(context, 'write', args.input);

        let input = args.input;
        if (hooks.beforeCreate) {
          input = await hooks.beforeCreate(input, context);
        }

        const result = await service.create(input);

        if (hooks.afterCreate) {
          await hooks.afterCreate(result, context);
        }

        return {
          success: true,
          message: `${singular} created successfully`,
          data: result,
        };
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Creation failed',
          errors: [
            {
              field: '_root',
              message: error instanceof Error ? error.message : 'Unknown error',
            },
          ],
        };
      }
    },

    // Update
    [`update${singular}`]: async (
      _parent,
      args: { id: string; input: UpdateInput },
      context,
    ): Promise<MutationResponse<T>> => {
      try {
        await checkAuth(context, 'write', args.input);

        let input = args.input;
        if (hooks.beforeUpdate) {
          input = await hooks.beforeUpdate(args.id, input, context);
        }

        const result = await service.update(args.id, input);

        if (hooks.afterUpdate) {
          await hooks.afterUpdate(result, context);
        }

        return {
          success: true,
          message: `${singular} updated successfully`,
          data: result,
        };
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Update failed',
          errors: [
            {
              field: '_root',
              message: error instanceof Error ? error.message : 'Unknown error',
            },
          ],
        };
      }
    },

    // Delete
    [`delete${singular}`]: async (
      _parent,
      args: { id: string },
      context,
    ): Promise<MutationResponse<boolean>> => {
      try {
        await checkAuth(context, 'write');

        if (hooks.beforeDelete) {
          await hooks.beforeDelete(args.id, context);
        }

        const success = await service.delete(args.id);

        if (success && hooks.afterDelete) {
          await hooks.afterDelete(args.id, context);
        }

        return {
          success,
          message: success ? `${singular} deleted successfully` : `${singular} not found`,
          data: success,
        };
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Deletion failed',
        };
      }
    },
  };

  // Return resolvers - cast to satisfy Resolvers type with varied arg types
  return {
    Query: queryResolvers,
    Mutation: mutationResolvers,
    [singular]: fieldResolvers,
  } as Resolvers;
}

// ============================================
// Type Definitions Generator
// ============================================

/**
 * Generate GraphQL type definitions for CRUD operations
 */
export function generateCrudTypeDefs(config: {
  name: string;
  fields: string;
  createInputFields: string;
  updateInputFields: string;
}): string {
  const { name, fields, createInputFields, updateInputFields } = config;
  const plural = `${name}s`;

  return `
    type ${name} {
      ${fields}
    }

    input Create${name}Input {
      ${createInputFields}
    }

    input Update${name}Input {
      ${updateInputFields}
    }

    type ${name}Response {
      success: Boolean!
      message: String
      data: ${name}
      errors: [FieldError!]
    }

    type ${plural}Response {
      items: [${name}!]!
      total: Int!
      page: Int!
      limit: Int!
      hasMore: Boolean!
      cursor: String
    }

    extend type Query {
      ${plural.toLowerCase()}(
        pagination: PaginationInput
        sort: [SortInput!]
        filters: [FilterInput!]
        search: String
      ): ${plural}Response!
      ${name.toLowerCase()}(id: ID!): ${name}
    }

    extend type Mutation {
      create${name}(input: Create${name}Input!): ${name}Response!
      update${name}(id: ID!, input: Update${name}Input!): ${name}Response!
      delete${name}(id: ID!): ${name}Response!
    }
  `;
}

/**
 * Common type definitions for pagination and filtering
 */
export const commonTypeDefs = `
  input PaginationInput {
    page: Int
    limit: Int
    cursor: String
  }

  input SortInput {
    field: String!
    order: SortOrder!
  }

  enum SortOrder {
    ASC
    DESC
  }

  input FilterInput {
    field: String!
    operator: FilterOperator!
    value: JSON!
  }

  enum FilterOperator {
    eq
    neq
    gt
    gte
    lt
    lte
    in
    contains
    startsWith
    endsWith
  }

  type FieldError {
    field: String!
    message: String!
    code: String
  }

  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    startCursor: String
    endCursor: String
  }
`;

// ============================================
// Resolver Factory
// ============================================

/**
 * Create resolvers object with type safety
 */
export function createResolverFactory(resolvers: Resolvers): Resolvers {
  return resolvers;
}

/**
 * Merge multiple resolver objects
 */
export function mergeResolvers(...resolversList: Resolvers[]): Resolvers {
  const merged: Resolvers = {};

  for (const resolvers of resolversList) {
    for (const [type, fields] of Object.entries(resolvers)) {
      if (!merged[type]) {
        merged[type] = {};
      }
      Object.assign(merged[type], fields);
    }
  }

  return merged;
}
