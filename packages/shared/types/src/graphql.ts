/**
 * GraphQL Types
 *
 * Types for Apollo Server GraphQL integration.
 *
 * @module @boilerplate/types/graphql
 */

// ============================================
// Context Types
// ============================================

/**
 * GraphQL context user
 */
export interface GraphQLUser {
  id: string;
  email?: string;
  role?: string;
  permissions?: string[];
}

/**
 * GraphQL request context
 */
export interface GraphQLContext {
  /** Authenticated user (if any) */
  user?: GraphQLUser;
  /** Request locale */
  locale: string;
  /** Translation function */
  t: (key: string, params?: Record<string, unknown>) => string;
  /** Request ID for tracing */
  requestId: string;
  /** Data loaders for batching */
  loaders?: Record<string, unknown>;
  /** Feature flags */
  featureFlags?: Record<string, boolean>;
  /** Original Express request */
  req?: unknown;
  /** Original Express response */
  res?: unknown;
}

/**
 * Context factory function
 */
export type GraphQLContextFactory = (params: {
  req: unknown;
  res: unknown;
}) => Promise<GraphQLContext> | GraphQLContext;

// ============================================
// Resolver Types
// ============================================

/**
 * Pagination input
 */
export interface PaginationInput {
  page?: number;
  limit?: number;
  cursor?: string;
}

/**
 * Sort input
 */
export interface SortInput {
  field: string;
  order: 'ASC' | 'DESC';
}

/**
 * Filter input
 */
export interface FilterInput {
  field: string;
  operator:
    | 'eq'
    | 'neq'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'in'
    | 'contains'
    | 'startsWith'
    | 'endsWith';
  value: string | number | boolean | string[];
}

/**
 * List query arguments
 */
export interface ListQueryArgs {
  pagination?: PaginationInput;
  sort?: SortInput[];
  filters?: FilterInput[];
  search?: string;
}

/**
 * GraphQL Paginated response (different structure from REST API)
 */
export interface GraphQLPaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  cursor?: string;
}

/**
 * Mutation response
 */
export interface MutationResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: GraphQLFieldError[];
}

/**
 * Field error
 */
export interface GraphQLFieldError {
  field: string;
  message: string;
  code?: string;
}

// ============================================
// Directive Types
// ============================================

/**
 * Auth directive options
 */
export interface AuthDirectiveOptions {
  /** Required roles (any of) */
  roles?: string[];
  /** Required permissions (all of) */
  permissions?: string[];
  /** Allow unauthenticated access */
  optional?: boolean;
}

/**
 * Rate limit directive options
 */
export interface RateLimitDirectiveOptions {
  /** Maximum requests */
  max: number;
  /** Window in seconds */
  window: number;
  /** Key prefix for rate limiting */
  keyPrefix?: string;
}

/**
 * Cache control directive options
 */
export interface CacheControlDirectiveOptions {
  /** Max age in seconds */
  maxAge: number;
  /** Scope */
  scope?: 'PUBLIC' | 'PRIVATE';
}

// ============================================
// Scalar Types
// ============================================

/**
 * Custom scalar definitions
 */
export type GraphQLScalarName =
  | 'DateTime'
  | 'Date'
  | 'Time'
  | 'JSON'
  | 'JSONObject'
  | 'UUID'
  | 'EmailAddress'
  | 'URL'
  | 'PhoneNumber'
  | 'PositiveInt'
  | 'NonNegativeInt'
  | 'PositiveFloat'
  | 'NonNegativeFloat';

// ============================================
// Configuration Types
// ============================================

/**
 * Apollo Server configuration
 */
export interface ApolloServerConfig {
  /** Enable GraphQL Playground/Studio */
  playground?: boolean;
  /** Enable introspection */
  introspection?: boolean;
  /** Enable debug mode */
  debug?: boolean;
  /** CORS options */
  cors?: {
    origin?: string | string[] | boolean;
    credentials?: boolean;
  };
  /** Path for GraphQL endpoint */
  path?: string;
  /** Context factory */
  context?: GraphQLContextFactory;
  /** Plugins */
  plugins?: unknown[];
  /** Format error function */
  formatError?: (error: unknown) => unknown;
  /** Cache configuration */
  cache?: 'bounded' | unknown;
}

/**
 * DataLoader configuration
 */
export interface DataLoaderConfig<K, V> {
  /** Batch function */
  batchFn: (keys: readonly K[]) => Promise<(V | Error)[]>;
  /** Cache key function */
  cacheKeyFn?: (key: K) => string;
  /** Maximum batch size */
  maxBatchSize?: number;
  /** Enable caching */
  cache?: boolean;
}

// ============================================
// Subscription Types
// ============================================

/**
 * Subscription event
 */
export interface SubscriptionEvent<T = unknown> {
  topic: string;
  payload: T;
}

/**
 * PubSub configuration
 */
export interface PubSubConfig {
  /** Redis connection for distributed pub/sub */
  redisUrl?: string;
}

// ============================================
// Error Types
// ============================================

/**
 * GraphQL error codes
 */
export type GraphQLErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'BAD_USER_INPUT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL_SERVER_ERROR'
  | 'VALIDATION_ERROR';

/**
 * GraphQL error extensions
 */
export interface GraphQLErrorExtensions {
  code: GraphQLErrorCode;
  field?: string;
  timestamp?: string;
  requestId?: string;
  [key: string]: unknown;
}
