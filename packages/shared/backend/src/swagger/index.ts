/**
 * Swagger/OpenAPI Documentation Module
 *
 * Provides comprehensive OpenAPI 3.0 documentation support including:
 * - Configuration generators for development and production
 * - JSDoc decorators and helpers for documenting endpoints
 * - Common response schemas
 *
 * @example
 * ```typescript
 * // Configuration
 * import { createSwaggerConfig, swaggerDocs } from '@boilerplate/shared-backend/swagger';
 *
 * const swaggerConfig = createSwaggerConfig({
 *   title: 'My API',
 *   version: '1.0.0',
 *   description: 'Production API',
 *   servers: [{ url: 'https://api.example.com' }],
 *   apiPaths: ['./src/routes/*.ts'],
 * });
 * ```
 *
 * @module @boilerplate/shared-backend/swagger
 */

// Configuration
export {
  createSwaggerConfig,
  createDevSwaggerConfig,
  createProdSwaggerConfig,
  defaultSecuritySchemes,
  commonSchemas,
} from './swagger.config';

export type {
  SwaggerConfig,
  SwaggerServer,
  SwaggerContact,
  SwaggerLicense,
  SwaggerTag,
  SwaggerSecurityScheme,
  SwaggerExternalDocs,
  SwaggerDefinition,
  SwaggerJsdocOptions,
} from './swagger.config';

// Decorators and helpers
export { swaggerDocs, swaggerExamples } from './decorators';

export type {
  EndpointDocsConfig,
  SwaggerParameter,
  SwaggerRequestBody,
  SwaggerResponse,
  SwaggerSecurity,
  SchemaProperty,
  ParameterIn,
  ParameterType,
  ContentType,
} from './decorators';
