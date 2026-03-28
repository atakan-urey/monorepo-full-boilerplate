/**
 * NestJS Module
 *
 * Shared NestJS building blocks: guards, pipes, decorators,
 * interceptors, filters, health module, and test utilities.
 *
 * @example
 * ```typescript
 * import {
 *   AuthGuard,
 *   RolesGuard,
 *   OptionalAuthGuard,
 *   ThrottlerBehindProxyGuard,
 *   ZodValidationPipe,
 *   ZodValidation,
 *   Public,
 *   Roles,
 *   CurrentUser,
 *   Auth,
 *   AuthWithRoles,
 *   ZodBody,
 *   ZodQuery,
 *   ZodParam,
 *   CorrelationIdInterceptor,
 *   LoggingInterceptor,
 *   MetricsInterceptor,
 *   TransformInterceptor,
 *   AllExceptionsFilter,
 *   NotFoundExceptionFilter,
 *   HealthModule,
 *   HealthController,
 *   MetricsModule,
 *   MetricsController,
 *   setupNestSwagger,
 * } from '@boilerplate/shared-backend/nestjs';
 * ```
 */

// Guards
export { AuthGuard, TOKEN_SERVICE_TOKEN } from './guards/auth.guard';
export { RolesGuard } from './guards/roles.guard';
export { OptionalAuthGuard } from './guards/optional-auth.guard';
export { ThrottlerBehindProxyGuard } from './guards/throttler-behind-proxy.guard';
export {
  MfaGuard,
  MFA_STORE_TOKEN,
  MFA_GUARD_OPTIONS_TOKEN,
  MFA_ERROR_CODES,
} from './guards/mfa.guard';
export type { MfaGuardOptions } from './guards/mfa.guard';
export {
  FeatureFlagGuard,
  FEATURE_FLAG_SERVICE_TOKEN,
  FEATURE_FLAG_USER_CONTEXT_TOKEN,
} from './guards/feature-flag.guard';
export type { GetUserContextFn } from './guards/feature-flag.guard';

// Pipes
export { ZodValidationPipe, ZodValidation } from './pipes/zod-validation.pipe';

// Decorators
export { IS_PUBLIC_KEY, Public } from './decorators/public.decorator';
export { ROLES_KEY, Roles } from './decorators/roles.decorator';
export { CurrentUser } from './decorators/current-user.decorator';
export { Auth, AuthWithRoles } from './decorators/auth.decorator';
export { ZodBody, ZodQuery, ZodParam } from './decorators/zod-body.decorator';
export { REQUIRE_MFA_KEY, RequireMfa } from './decorators/mfa.decorator';
export { FEATURE_FLAG_KEY, RequireFeature } from './decorators/feature-flag.decorator';
export { Locale, Translation } from './decorators/locale.decorator';

// Interceptors
export {
  CorrelationIdInterceptor,
  CORRELATION_ID_HEADER,
  REQUEST_ID_HEADER,
} from './interceptors/correlation-id.interceptor';
export { LoggingInterceptor } from './interceptors/logging.interceptor';
export type { LoggingInterceptorOptions } from './interceptors/logging.interceptor';
export { MetricsInterceptor } from './interceptors/metrics.interceptor';
export type { MetricsInterceptorOptions } from './interceptors/metrics.interceptor';
export { TransformInterceptor } from './interceptors/transform.interceptor';
export {
  createUploadOptions,
  imageUploadOptions,
  documentUploadOptions,
  avatarUploadOptions,
  videoUploadOptions,
  audioUploadOptions,
  IMAGE_MIME_TYPES,
  DOCUMENT_MIME_TYPES,
  VIDEO_MIME_TYPES,
  AUDIO_MIME_TYPES,
} from './interceptors/upload.interceptor';
export type { NestUploadConfig } from './interceptors/upload.interceptor';
export { I18nInterceptor, I18N_INTERCEPTOR_OPTIONS_TOKEN } from './interceptors/i18n.interceptor';
export type { I18nInterceptorOptions } from './interceptors/i18n.interceptor';

// Filters
export { AllExceptionsFilter } from './filters/all-exceptions.filter';
export type { AllExceptionsFilterOptions } from './filters/all-exceptions.filter';
export { NotFoundExceptionFilter } from './filters/not-found-exception.filter';

// Modules
export { HealthModule } from './modules/health/health.module';
export { HealthController } from './modules/health/health.controller';
export { setupNestSwagger } from './modules/swagger/swagger.setup';
export type { SwaggerSetupOptions } from './modules/swagger/swagger.setup';
export { MetricsModule } from './modules/metrics/metrics.module';
export { MetricsController } from './modules/metrics/metrics.controller';
export { TelegramWebhookModule } from './modules/telegram/telegram-webhook.module';
export type { TelegramModuleAsyncOptions } from './modules/telegram/telegram-webhook.module';
export {
  TelegramWebhookController,
  TELEGRAM_CONFIG,
} from './modules/telegram/telegram-webhook.controller';

// Base Controllers
export { NestBaseController } from './base/nest-base.controller';
export { NestBaseMongoController } from './base/nest-base-mongo.controller';

// RBAC Module
export { RbacModule } from './rbac/rbac.module';
export { RbacGuard } from './rbac/rbac.guard';
export {
  AdminAuthGuardBase,
  AdminAuthGuardTypeORM,
  AdminAuthGuardMongoose,
  createAdminAuthGuardTypeORM,
  createAdminAuthGuardMongoose,
} from './rbac/admin-auth.guard';
export {
  CHECK_PERMISSION_KEY,
  CHECK_ANY_PERMISSION_KEY,
  CHECK_ALL_PERMISSIONS_KEY,
  REQUIRE_SUPER_ADMIN_KEY,
  CheckPermission,
  CheckAnyPermission,
  CheckAllPermissions,
  RequireSuperAdmin,
  CurrentAdmin,
} from './rbac/rbac.decorators';
export type { PermissionMetadata } from './rbac/rbac.decorators';
export { NestAdministratorController } from './rbac/administrator.controller';
export { NestRoleController } from './rbac/role.controller';
export { NestPermissionController } from './rbac/permission.controller';
export { NestAdministratorMongoController } from './rbac/administrator-mongo.controller';
export { NestRoleMongoController } from './rbac/role-mongo.controller';
export { NestPermissionMongoController } from './rbac/permission-mongo.controller';

// Query Utilities
export {
  validateSortByField,
  filterAllowedFields,
  stripPaginationParams,
  stripPaginationParamsMongo,
  clampPage,
  clampLimit,
  normalizeSortOrder,
} from './utils/query.utils';

// Test Utilities
export {
  createTestingModule,
  createMockRepository,
  createMockService,
  createMockExecutionContext,
  createMockCallHandler,
  createMockRedisService,
} from './test-utils/testing.helpers';
export type { MockExecutionContextOptions } from './test-utils/testing.helpers';
