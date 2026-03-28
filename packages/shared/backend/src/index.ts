/**
 * Shared Backend Package
 *
 * @module @boilerplate/shared-backend
 *
 * @example
 * ```typescript
 * // Base classes
 * import { BaseService, BaseMongoService } from '@boilerplate/shared-backend';
 *
 * // Config
 * import { PostgreSQLManager, RedisManager } from '@boilerplate/shared-backend';
 *
 * // Observability
 * import { ObservabilityLogger, Metrics } from '@boilerplate/shared-backend';
 *
 * // Test utils (import separately)
 * import { setupPostgres, createMockLogger } from '@boilerplate/shared-backend/test-utils';
 * ```
 */

// ============================================
// Base Classes
// ============================================
export { BaseService, BaseServiceCore, BaseMongoService, BaseEntity } from './base';

// Base types
export type {
  PaginationOptions,
  PaginatedResult,
  PopulateOption,
  PopulateFields,
  QueryParams,
  BaseFilter,
  FilterOperator,
  AdvancedFilterCondition,
  ParsedAdvancedFilters,
  CursorPaginationOptions,
  CursorPaginatedResponse,
  AggregateFunction,
  GroupByResult,
} from './base';

// Advanced Filters
export { parseAdvancedFilters, toTypeORMWhere, toMongoFilter } from './base';

// ============================================
// Config
// ============================================
export * from './config';

// ============================================
// Errors
// ============================================
export {
  ApiError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  // Classification and sanitization
  classifyError,
  isOperationalError,
  shouldAlertOnError,
  getErrorCode,
  sanitizeForClient,
  sanitizeErrorMessage,
  sanitizeFieldErrors,
  extractInternalDetails,
  createSafeError,
  isSanitized,
  // Sensitive pattern detection
  containsSensitiveInfo,
  getSensitivePatternCategory,
  findAllSensitivePatterns,
  containsHighSeveritySensitiveInfo,
  removeSensitivePatterns,
  SENSITIVE_PATTERNS,
} from './errors';

export type { SanitizeOptions } from './errors';

// ============================================
// Logger (basic)
// ============================================
export { createLogger as createBasicLogger, logger as basicLogger } from './logger';
export type { Logger as BasicLogger } from './logger';

// ============================================
// Utils
// ============================================
export * from './utils';

// ============================================
// Validators
// ============================================
export {
  validate as validateSchema,
  validateData,
  z,
  ZodError,
  isZodError,
  zodToFormErrors,
  zodToFlatErrors,
  formatApiError,
  safeValidate,
} from './validators';
export type { ZodType } from './validators';

// ============================================
// Types (framework-agnostic)
// ============================================
export type {
  PaginationParams,
  PaginatedResult as DeprecatedPaginatedResult,
  SoftDeleteEntity,
  FindOptions,
  ApiResponse,
  ServiceResponse,
  EventPayload,
  CacheOptions,
  JobOptions,
  FileUploadResult,
} from './types';
// Note: BaseEntity interface is in ./types but we export the class from ./base

// ============================================
// RBAC
// ============================================
export * from './rbac';

// ============================================
// Search (Meilisearch)
// ============================================
export * from './search';

// ============================================
// Messaging
// ============================================
// NOTE: Messaging is exported separately for optional usage
// import from '@boilerplate/shared-backend/messaging'
// Required peer dependencies: kafkajs | amqplib
// Features: Kafka, RabbitMQ brokers with factory pattern

// ============================================
// Observability
// ============================================
export {
  createLogger as createObservabilityLogger,
  Logger as ObservabilityLogger,
  Logger as Logger,
  defaultLogger,
} from './observability/logger';
export type { LoggerConfig, LogMetadata } from './observability/logger';

// Core Metrics
export { Metrics, initializeMetrics, getMetrics } from './observability/metrics';
export type { MetricsConfig } from './observability/metrics';

// Extended Metrics (rate-limit, database, business, queue)
export * from './observability/metrics/index';

// Health Checks
export * from './observability/health-check';

// Alerts (Telegram, Slack, etc.)
export * from './observability/alerts';

// ============================================
// Storage (S3, Upload)
// ============================================
export * from './storage';

// ============================================
// AI (Vector Store, Embeddings, RAG, Agents)
// ============================================
export * from './ai';

// ============================================
// Auth (Session, JWT, MFA, OAuth)
// ============================================
export * from './auth';

// ============================================
// i18n (Internationalization)
// ============================================
export * from './i18n';

// ============================================
// Swagger/OpenAPI Documentation
// ============================================
// NOTE: Swagger is exported separately for optional usage
// import from '@boilerplate/shared-backend/swagger'
// Required peer dependencies: swagger-jsdoc

// ============================================
// Feature Flags
// ============================================
// NOTE: Feature flags are exported separately for optional usage
// import from '@boilerplate/shared-backend/feature-flags'
// Required peer dependencies: ioredis (already included)

// ============================================
// A/B Testing
// ============================================
// NOTE: A/B testing is exported separately for optional usage
// import from '@boilerplate/shared-backend/ab-testing'
// Required peer dependencies: ioredis (already included)
// Features: Experiment management, consistent variant assignment, analytics, statistical significance

// ============================================
// Queue (Background Jobs)
// ============================================
// NOTE: Queue module is exported separately for optional usage
// import from '@boilerplate/shared-backend/queue'
// Required peer dependencies: bullmq, @bull-board/api
// Features: Typed queues, workers, scheduled jobs, Bull Board admin UI

// ============================================
// GraphQL (Apollo Server)
// ============================================
// NOTE: GraphQL module is exported separately for optional usage
// import from '@boilerplate/shared-backend/graphql'
// Required peer dependencies: @apollo/server, graphql, @graphql-tools/schema, @graphql-tools/utils
// Features: Apollo Server integration, custom scalars, directives, CRUD resolvers

// ============================================
// WebSocket (Socket.io)
// ============================================
// NOTE: WebSocket module is exported separately for optional usage
// import from '@boilerplate/shared-backend/websocket'
// Required peer dependencies: socket.io, @socket.io/redis-adapter
// Features: JWT auth, room management, presence tracking, Redis adapter for scaling

// ============================================
// LangGraph (LangChain graph orchestration)
// ============================================
// NOTE: LangGraph module is exported separately for optional usage
// import from '@boilerplate/shared-backend/langgraph'
// Required peer dependencies: @langchain/core, @langchain/langgraph
// Optional peer dependencies: @langchain/google-genai, @langchain/anthropic, @langchain/openai
// Features: ModelProvider, graph builder, tool context, SSE streaming

// NOTE: test-utils are exported separately
// import from '@boilerplate/shared-backend/test-utils'
