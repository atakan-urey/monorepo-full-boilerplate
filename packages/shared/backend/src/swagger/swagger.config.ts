/**
 * OpenAPI/Swagger Configuration
 *
 * Provides OpenAPI 3.0 specification configuration and documentation generation
 *
 * @example
 * ```typescript
 * import { createSwaggerConfig } from '@boilerplate/shared-backend/swagger';
 *
 * const swaggerSpec = createSwaggerConfig({
 *   title: 'My API',
 *   version: '1.0.0',
 *   description: 'API documentation',
 *   servers: [{ url: 'http://localhost:3000', description: 'Development' }],
 *   apiPaths: ['./src/routes/*.ts'],
 * });
 * ```
 */

// Local type definitions for optional peer dependencies
interface SwaggerDefinition {
  openapi?: string;
  info: {
    title: string;
    version: string;
    description?: string;
    termsOfService?: string;
    contact?: { name?: string; url?: string; email?: string };
    license?: { name: string; url?: string };
  };
  servers?: Array<{ url: string; description?: string; variables?: Record<string, unknown> }>;
  tags?: Array<{ name: string; description?: string }>;
  components?: Record<string, unknown>;
  security?: Array<Record<string, string[]>>;
  externalDocs?: { url: string; description?: string };
  [key: string]: unknown;
}

interface SwaggerJsdocOptions {
  definition?: SwaggerDefinition;
  swaggerDefinition?: SwaggerDefinition;
  apis: string[];
  [key: string]: unknown;
}

/**
 * Server configuration for OpenAPI
 */
export interface SwaggerServer {
  url: string;
  description?: string;
  variables?: Record<
    string,
    {
      default: string;
      description?: string;
      enum?: string[];
    }
  >;
}

/**
 * Contact information for the API
 */
export interface SwaggerContact {
  name?: string;
  url?: string;
  email?: string;
}

/**
 * License information for the API
 */
export interface SwaggerLicense {
  name: string;
  url?: string;
}

/**
 * External documentation link
 */
export interface SwaggerExternalDocs {
  description?: string;
  url: string;
}

/**
 * Tag for grouping API operations
 */
export interface SwaggerTag {
  name: string;
  description?: string;
  externalDocs?: SwaggerExternalDocs;
}

/**
 * Security scheme configuration
 */
export interface SwaggerSecurityScheme {
  type: 'apiKey' | 'http' | 'oauth2' | 'openIdConnect';
  description?: string;
  name?: string;
  in?: 'query' | 'header' | 'cookie';
  scheme?: string;
  bearerFormat?: string;
  flows?: Record<string, unknown>;
  openIdConnectUrl?: string;
}

/**
 * Configuration options for Swagger/OpenAPI specification
 */
export interface SwaggerConfig {
  /** API title */
  title: string;
  /** API version */
  version: string;
  /** API description */
  description?: string;
  /** Terms of service URL */
  termsOfService?: string;
  /** Contact information */
  contact?: SwaggerContact;
  /** License information */
  license?: SwaggerLicense;
  /** Server configurations */
  servers?: SwaggerServer[];
  /** API tags for grouping */
  tags?: SwaggerTag[];
  /** External documentation */
  externalDocs?: SwaggerExternalDocs;
  /** Security schemes */
  securitySchemes?: Record<string, SwaggerSecurityScheme>;
  /** Global security requirements */
  security?: Array<Record<string, string[]>>;
  /** Paths to API route files (glob patterns) */
  apiPaths: string[];
  /** Base path for API */
  basePath?: string;
}

/**
 * Default security schemes for common authentication patterns
 */
export const defaultSecuritySchemes: Record<string, SwaggerSecurityScheme> = {
  bearerAuth: {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'JWT Bearer token authentication',
  },
  apiKeyHeader: {
    type: 'apiKey',
    in: 'header',
    name: 'X-API-Key',
    description: 'API key passed in header',
  },
  cookieAuth: {
    type: 'apiKey',
    in: 'cookie',
    name: 'session',
    description: 'Session cookie authentication',
  },
};

/**
 * Common response schemas for reuse
 */
export const commonSchemas = {
  Error: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: false,
      },
      error: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description: 'Human-readable error message',
          },
          messageKey: {
            type: 'string',
            description: 'i18n key for client-side translation',
          },
          statusCode: {
            type: 'integer',
            description: 'HTTP status code',
          },
          code: {
            type: 'string',
            description: 'Error code for programmatic handling',
          },
          requestId: {
            type: 'string',
            description: 'Request ID for support reference',
          },
        },
        required: ['message', 'statusCode'],
      },
    },
    required: ['success', 'error'],
  },
  PaginatedResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true,
      },
      data: {
        type: 'array',
        items: {},
        description: 'Array of items',
      },
      pagination: {
        type: 'object',
        properties: {
          page: {
            type: 'integer',
            description: 'Current page number',
          },
          limit: {
            type: 'integer',
            description: 'Items per page',
          },
          total: {
            type: 'integer',
            description: 'Total number of items',
          },
          totalPages: {
            type: 'integer',
            description: 'Total number of pages',
          },
          hasNextPage: {
            type: 'boolean',
          },
          hasPreviousPage: {
            type: 'boolean',
          },
        },
      },
    },
  },
  SuccessResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true,
      },
      data: {
        type: 'object',
        description: 'Response data',
      },
      message: {
        type: 'string',
        description: 'Optional success message',
      },
    },
    required: ['success'],
  },
  ValidationError: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: false,
      },
      error: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            example: 'Validation failed',
          },
          messageKey: {
            type: 'string',
            example: 'validation.failed',
          },
          statusCode: {
            type: 'integer',
            example: 400,
          },
          code: {
            type: 'string',
            example: 'VALIDATION_ERROR',
          },
          details: {
            type: 'object',
            additionalProperties: {
              type: 'string',
            },
            description: 'Field-level validation errors',
          },
        },
      },
    },
  },
};

/**
 * Creates OpenAPI/Swagger specification configuration
 *
 * @param config - Swagger configuration options
 * @returns swagger-jsdoc Options object
 */
export function createSwaggerConfig(config: SwaggerConfig): SwaggerJsdocOptions {
  const {
    title,
    version,
    description,
    termsOfService,
    contact,
    license,
    servers = [],
    tags = [],
    externalDocs,
    securitySchemes = defaultSecuritySchemes,
    security,
    apiPaths,
    basePath,
  } = config;

  const swaggerDefinition: SwaggerDefinition = {
    openapi: '3.0.3',
    info: {
      title,
      version,
      ...(description && { description }),
      ...(termsOfService && { termsOfService }),
      ...(contact && { contact }),
      ...(license && { license }),
    },
    servers:
      servers.length > 0
        ? servers
        : [{ url: 'http://localhost:3000', description: 'Development server' }],
    ...(tags.length > 0 && { tags }),
    ...(externalDocs && { externalDocs }),
    components: {
      securitySchemes,
      schemas: commonSchemas,
    },
    ...(security && { security }),
    ...(basePath && { basePath }),
  };

  return {
    definition: swaggerDefinition,
    apis: apiPaths,
  };
}

/**
 * Pre-configured Swagger config for development
 */
export function createDevSwaggerConfig(
  overrides: Partial<SwaggerConfig> = {},
): SwaggerJsdocOptions {
  return createSwaggerConfig({
    title: 'API Documentation',
    version: '1.0.0',
    description: 'Development API documentation',
    servers: [
      { url: 'http://localhost:3000', description: 'Development server' },
      { url: 'http://localhost:3001', description: 'Alternative port' },
    ],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Users', description: 'User management' },
      { name: 'Health', description: 'Health check endpoints' },
    ],
    apiPaths: ['./src/routes/**/*.ts', './src/controllers/**/*.ts'],
    ...overrides,
  });
}

/**
 * Pre-configured Swagger config for production
 */
export function createProdSwaggerConfig(
  serverUrl: string,
  overrides: Partial<SwaggerConfig> = {},
): SwaggerJsdocOptions {
  return createSwaggerConfig({
    title: 'API Documentation',
    version: process.env['APP_VERSION'] || '1.0.0',
    description: 'Production API documentation',
    servers: [{ url: serverUrl, description: 'Production server' }],
    security: [{ bearerAuth: [] }],
    apiPaths: ['./src/routes/**/*.ts', './src/controllers/**/*.ts'],
    ...overrides,
  });
}

// Re-export local types
export type { SwaggerDefinition, SwaggerJsdocOptions };
