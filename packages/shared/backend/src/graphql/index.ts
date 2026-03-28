/**
 * GraphQL Module
 *
 * Apollo Server integration with Express, custom scalars, directives,
 * and CRUD resolver patterns.
 *
 * @example
 * ```typescript
 * import {
 *   createApolloMiddleware,
 *   createContextFactory,
 *   createCrudResolvers,
 *   scalars,
 *   scalarTypeDefs,
 *   directiveTypeDefs,
 *   applyDirectives,
 *   commonTypeDefs,
 * } from '@boilerplate/shared-backend/graphql';
 *
 * // Build type definitions
 * const typeDefs = gql`
 *   ${scalarTypeDefs}
 *   ${directiveTypeDefs}
 *   ${commonTypeDefs}
 *
 *   type User {
 *     id: UUID!
 *     email: EmailAddress!
 *     name: String!
 *     createdAt: DateTime!
 *   }
 *
 *   type Query {
 *     me: User @auth
 *     users: [User!]! @auth(roles: ["admin"])
 *   }
 * `;
 *
 * // Build resolvers
 * const { Query, Mutation } = createCrudResolvers({
 *   name: 'User',
 *   service: userService,
 * });
 *
 * const resolvers = {
 *   ...scalars,
 *   Query,
 *   Mutation,
 * };
 *
 * // Build schema with directives
 * let schema = makeExecutableSchema({ typeDefs, resolvers });
 * schema = applyDirectives(schema);
 *
 * // Create Apollo middleware
 * const { middleware, server } = await createApolloMiddleware({
 *   schema,
 *   context: createContextFactory({
 *     getUserFromToken: verifyToken,
 *   }),
 * });
 *
 * app.use('/graphql', middleware);
 * ```
 *
 * @module @boilerplate/shared-backend/graphql
 */

// Apollo Server Configuration
export {
  createApolloMiddleware,
  createApolloServerWithDrain,
  createErrorFormatter,
  getGraphQLHealthCheckResponse,
  createLoggingPlugin,
  // NestJS helpers
  createGraphQLModuleOptions,
} from './apollo.config';

export type {
  ApolloMiddlewareOptions,
  ApolloMiddlewareResult,
  // NestJS types
  GraphQLModuleConfigOptions,
  NestGraphQLModuleOptions,
} from './apollo.config';

// Context
export {
  createContextFactory,
  requireAuth,
  hasRole,
  hasAnyRole,
  hasPermission,
  hasAllPermissions,
  isFeatureEnabled,
} from './context';

export type { ContextFactoryOptions } from './context';

// Scalars
export {
  scalars,
  scalarTypeDefs,
  getScalar,
  DateTimeScalar,
  DateScalar,
  JSONScalar,
  UUIDScalar,
  EmailAddressScalar,
  URLScalar,
  PositiveIntScalar,
  NonNegativeIntScalar,
} from './scalars';

// Directives
export {
  directiveTypeDefs,
  authDirectiveTransformer,
  rateLimitDirectiveTransformer,
  upperDirectiveTransformer,
  lowerDirectiveTransformer,
  trimDirectiveTransformer,
  applyDirectives,
} from './directives';

// Base Resolver
export {
  createCrudResolvers,
  generateCrudTypeDefs,
  commonTypeDefs,
  createResolverFactory,
  mergeResolvers,
} from './base.resolver';

export type { CrudService, CrudResolverConfig, ResolverFn, Resolvers } from './base.resolver';

// Re-export types from @boilerplate/types
export type {
  // Context types
  GraphQLUser,
  GraphQLContext,
  GraphQLContextFactory,
  // Resolver types
  PaginationInput,
  SortInput,
  FilterInput,
  ListQueryArgs,
  PaginatedResponse,
  MutationResponse,
  GraphQLFieldError,
  // Directive types
  AuthDirectiveOptions,
  RateLimitDirectiveOptions,
  CacheControlDirectiveOptions,
  // Scalar types
  GraphQLScalarName,
  // Config types
  ApolloServerConfig,
  DataLoaderConfig,
  // Subscription types
  SubscriptionEvent,
  PubSubConfig,
  // Error types
  GraphQLErrorCode,
  GraphQLErrorExtensions,
} from '@boilerplate/types';
