/**
 * JSDoc Decorators and Helpers for Swagger Documentation
 *
 * Provides TypeScript decorators and JSDoc comment generators for
 * documenting API endpoints with OpenAPI/Swagger specifications.
 *
 * @example
 * ```typescript
 * import { swaggerDocs } from '@boilerplate/shared-backend/swagger';
 *
 * // Generate JSDoc comment for an endpoint
 * const docs = swaggerDocs.endpoint({
 *   summary: 'Get user by ID',
 *   tag: 'Users',
 *   params: [{ name: 'id', in: 'path', type: 'string', required: true }],
 *   responses: {
 *     200: { description: 'User found', schema: 'User' },
 *     404: { description: 'User not found' },
 *   },
 * });
 * ```
 */

/**
 * Parameter location in request
 */
export type ParameterIn = 'query' | 'path' | 'header' | 'cookie';

/**
 * Parameter type
 */
export type ParameterType = 'string' | 'integer' | 'number' | 'boolean' | 'array' | 'object';

/**
 * Request body content types
 */
export type ContentType =
  | 'application/json'
  | 'multipart/form-data'
  | 'application/x-www-form-urlencoded';

/**
 * API parameter definition
 */
export interface SwaggerParameter {
  name: string;
  in: ParameterIn;
  type: ParameterType;
  description?: string;
  required?: boolean;
  example?: unknown;
  schema?: object;
  enum?: string[];
  format?: string;
  default?: unknown;
}

/**
 * Request body definition
 */
export interface SwaggerRequestBody {
  description?: string;
  required?: boolean;
  contentType?: ContentType;
  schema: object | string;
  example?: unknown;
}

/**
 * Response definition
 */
export interface SwaggerResponse {
  description: string;
  schema?: object | string;
  example?: unknown;
  headers?: Record<string, { description: string; schema: object }>;
}

/**
 * Security requirement
 */
export interface SwaggerSecurity {
  bearerAuth?: string[];
  apiKeyHeader?: string[];
  cookieAuth?: string[];
}

/**
 * Endpoint documentation configuration
 */
export interface EndpointDocsConfig {
  /** Operation summary */
  summary: string;
  /** Detailed description */
  description?: string;
  /** Tag for grouping */
  tag: string;
  /** Additional tags */
  tags?: string[];
  /** Operation ID (unique identifier) */
  operationId?: string;
  /** Request parameters */
  params?: SwaggerParameter[];
  /** Request body */
  requestBody?: SwaggerRequestBody;
  /** Response definitions keyed by status code */
  responses?: Record<number, SwaggerResponse>;
  /** Security requirements */
  security?: SwaggerSecurity[];
  /** Mark as deprecated */
  deprecated?: boolean;
  /** External documentation link */
  externalDocs?: { url: string; description?: string };
}

/**
 * Schema property definition
 */
export interface SchemaProperty {
  type: ParameterType;
  description?: string;
  example?: unknown;
  format?: string;
  enum?: string[];
  items?: object;
  $ref?: string;
  nullable?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;
  default?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

/**
 * Generates a parameter JSDoc block
 */
export function generateParameterDocs(param: SwaggerParameter): string {
  const lines: string[] = [];

  lines.push(` *     ${param.in}:`);
  lines.push(` *       name: ${param.name}`);

  if (param.description) {
    lines.push(` *       description: ${param.description}`);
  }

  if (param.required !== undefined) {
    lines.push(` *       required: ${param.required}`);
  }

  lines.push(` *       schema:`);
  lines.push(` *         type: ${param.type}`);

  if (param.format) {
    lines.push(` *           format: ${param.format}`);
  }

  if (param.enum) {
    lines.push(` *           enum: [${param.enum.join(', ')}]`);
  }

  if (param.example !== undefined) {
    lines.push(` *           example: ${JSON.stringify(param.example)}`);
  }

  if (param.default !== undefined) {
    lines.push(` *           default: ${JSON.stringify(param.default)}`);
  }

  return lines.join('\n');
}

/**
 * Generates request body JSDoc block
 */
export function generateRequestBodyDocs(body: SwaggerRequestBody): string {
  const contentType = body.contentType || 'application/json';
  const lines: string[] = [];

  lines.push(` * @swagger`);
  lines.push(` *   requestBody:`);

  if (body.description) {
    lines.push(` *     description: ${body.description}`);
  }

  if (body.required !== undefined) {
    lines.push(` *     required: ${body.required}`);
  }

  lines.push(` *     content:`);
  lines.push(` *       ${contentType}:`);
  lines.push(` *         schema:`);

  if (typeof body.schema === 'string') {
    lines.push(` *           $ref: '#/components/schemas/${body.schema}'`);
  } else {
    const schemaStr = JSON.stringify(body.schema, null, 2)
      .split('\n')
      .map((line, index) => (index === 0 ? line : ` *           ${line}`))
      .join('\n');
    lines.push(` *           ${schemaStr}`);
  }

  if (body.example) {
    lines.push(` *         example:`);
    const exampleStr = JSON.stringify(body.example, null, 2)
      .split('\n')
      .map((line) => ` *           ${line}`)
      .join('\n');
    lines.push(exampleStr);
  }

  return lines.join('\n');
}

/**
 * Generates response JSDoc block
 */
export function generateResponseDocs(statusCode: number, response: SwaggerResponse): string {
  const lines: string[] = [];

  lines.push(` *     ${statusCode}:`);
  lines.push(` *       description: ${response.description}`);

  if (response.schema) {
    lines.push(` *       content:`);
    lines.push(` *         application/json:`);
    lines.push(` *           schema:`);

    if (typeof response.schema === 'string') {
      lines.push(` *             $ref: '#/components/schemas/${response.schema}'`);
    } else {
      const schemaStr = JSON.stringify(response.schema, null, 2)
        .split('\n')
        .map((line, index) => (index === 0 ? line : ` *             ${line}`))
        .join('\n');
      lines.push(` *             ${schemaStr}`);
    }
  }

  if (response.example) {
    lines.push(` *           example:`);
    const exampleStr = JSON.stringify(response.example, null, 2)
      .split('\n')
      .map((line) => ` *             ${line}`)
      .join('\n');
    lines.push(exampleStr);
  }

  return lines.join('\n');
}

/**
 * Swagger documentation generators
 */
export const swaggerDocs = {
  /**
   * Generates JSDoc comment for an API endpoint
   * Use this before your route handler
   */
  endpoint(config: EndpointDocsConfig): string {
    const lines: string[] = ['/**', ' * @swagger'];

    // Tags
    const allTags = [config.tag, ...(config.tags || [])];
    lines.push(` *   tags: [${allTags.join(', ')}]`);

    // Summary and description
    lines.push(` *   summary: ${config.summary}`);
    if (config.description) {
      lines.push(` *   description: ${config.description}`);
    }

    // Operation ID
    if (config.operationId) {
      lines.push(` *   operationId: ${config.operationId}`);
    }

    // Deprecated
    if (config.deprecated) {
      lines.push(` *   deprecated: true`);
    }

    // Parameters
    if (config.params && config.params.length > 0) {
      lines.push(` *   parameters:`);
      for (const param of config.params) {
        lines.push(` *     - name: ${param.name}`);
        lines.push(` *       in: ${param.in}`);
        if (param.description) {
          lines.push(` *       description: ${param.description}`);
        }
        lines.push(` *       required: ${param.required ?? false}`);
        lines.push(` *       schema:`);
        lines.push(` *         type: ${param.type}`);
        if (param.example !== undefined) {
          lines.push(` *         example: ${JSON.stringify(param.example)}`);
        }
      }
    }

    // Request body
    if (config.requestBody) {
      lines.push(` *   requestBody:`);
      if (config.requestBody.description) {
        lines.push(` *     description: ${config.requestBody.description}`);
      }
      lines.push(` *     required: ${config.requestBody.required ?? true}`);
      lines.push(` *     content:`);
      lines.push(` *       ${config.requestBody.contentType || 'application/json'}:`);
      lines.push(` *         schema:`);
      if (typeof config.requestBody.schema === 'string') {
        lines.push(` *           $ref: '#/components/schemas/${config.requestBody.schema}'`);
      } else {
        lines.push(` *           type: object`);
      }
    }

    // Responses
    if (config.responses) {
      lines.push(` *   responses:`);
      for (const [code, response] of Object.entries(config.responses)) {
        lines.push(` *     ${code}:`);
        lines.push(` *       description: ${response.description}`);
        if (response.schema) {
          lines.push(` *       content:`);
          lines.push(` *         application/json:`);
          lines.push(` *           schema:`);
          if (typeof response.schema === 'string') {
            lines.push(` *             $ref: '#/components/schemas/${response.schema}'`);
          }
        }
      }
    }

    // Security
    if (config.security && config.security.length > 0) {
      lines.push(` *   security:`);
      for (const sec of config.security) {
        for (const [scheme, scopes] of Object.entries(sec)) {
          lines.push(` *     - ${scheme}: [${scopes.join(', ')}]`);
        }
      }
    }

    lines.push(' */');
    return lines.join('\n');
  },

  /**
   * Generates JSDoc for a schema/model definition
   */
  schema(
    name: string,
    properties: Record<string, SchemaProperty>,
    options: {
      description?: string;
      required?: string[];
      example?: object;
    } = {},
  ): string {
    const lines: string[] = ['/**', ' * @swagger', ' * components:', ' *   schemas:'];
    lines.push(` *     ${name}:`);
    lines.push(` *       type: object`);

    if (options.description) {
      lines.push(` *       description: ${options.description}`);
    }

    if (options.required && options.required.length > 0) {
      lines.push(` *       required: [${options.required.join(', ')}]`);
    }

    lines.push(` *       properties:`);

    for (const [propName, prop] of Object.entries(properties)) {
      lines.push(` *         ${propName}:`);
      lines.push(` *           type: ${prop.type}`);
      if (prop.description) {
        lines.push(` *           description: ${prop.description}`);
      }
      if (prop.format) {
        lines.push(` *           format: ${prop.format}`);
      }
      if (prop.example !== undefined) {
        lines.push(` *           example: ${JSON.stringify(prop.example)}`);
      }
    }

    if (options.example) {
      lines.push(` *       example:`);
      const exampleStr = JSON.stringify(options.example, null, 2)
        .split('\n')
        .map((line) => ` *         ${line}`)
        .join('\n');
      lines.push(exampleStr);
    }

    lines.push(' */');
    return lines.join('\n');
  },

  /**
   * Quick helper for common CRUD endpoints
   */
  crud: {
    list(tag: string, modelName: string): string {
      return swaggerDocs.endpoint({
        summary: `List all ${modelName}s`,
        tag,
        params: [
          { name: 'page', in: 'query', type: 'integer', description: 'Page number', example: 1 },
          {
            name: 'limit',
            in: 'query',
            type: 'integer',
            description: 'Items per page',
            example: 10,
          },
          {
            name: 'sort',
            in: 'query',
            type: 'string',
            description: 'Sort field',
            example: 'createdAt',
          },
          {
            name: 'order',
            in: 'query',
            type: 'string',
            description: 'Sort order',
            example: 'desc',
          },
        ],
        responses: {
          200: { description: `${modelName}s retrieved successfully`, schema: 'PaginatedResponse' },
          401: { description: 'Unauthorized', schema: 'Error' },
        },
        security: [{ bearerAuth: [] }],
      });
    },

    getById(tag: string, modelName: string): string {
      return swaggerDocs.endpoint({
        summary: `Get ${modelName} by ID`,
        tag,
        params: [
          {
            name: 'id',
            in: 'path',
            type: 'string',
            required: true,
            description: `${modelName} ID`,
          },
        ],
        responses: {
          200: { description: `${modelName} found`, schema: modelName },
          404: { description: `${modelName} not found`, schema: 'Error' },
          401: { description: 'Unauthorized', schema: 'Error' },
        },
        security: [{ bearerAuth: [] }],
      });
    },

    create(tag: string, modelName: string, inputSchema: string): string {
      return swaggerDocs.endpoint({
        summary: `Create a new ${modelName}`,
        tag,
        requestBody: {
          description: `${modelName} data`,
          required: true,
          schema: inputSchema,
        },
        responses: {
          201: { description: `${modelName} created`, schema: modelName },
          400: { description: 'Validation error', schema: 'ValidationError' },
          401: { description: 'Unauthorized', schema: 'Error' },
        },
        security: [{ bearerAuth: [] }],
      });
    },

    update(tag: string, modelName: string, inputSchema: string): string {
      return swaggerDocs.endpoint({
        summary: `Update ${modelName} by ID`,
        tag,
        params: [
          {
            name: 'id',
            in: 'path',
            type: 'string',
            required: true,
            description: `${modelName} ID`,
          },
        ],
        requestBody: {
          description: `Updated ${modelName} data`,
          required: true,
          schema: inputSchema,
        },
        responses: {
          200: { description: `${modelName} updated`, schema: modelName },
          400: { description: 'Validation error', schema: 'ValidationError' },
          404: { description: `${modelName} not found`, schema: 'Error' },
          401: { description: 'Unauthorized', schema: 'Error' },
        },
        security: [{ bearerAuth: [] }],
      });
    },

    delete(tag: string, modelName: string): string {
      return swaggerDocs.endpoint({
        summary: `Delete ${modelName} by ID`,
        tag,
        params: [
          {
            name: 'id',
            in: 'path',
            type: 'string',
            required: true,
            description: `${modelName} ID`,
          },
        ],
        responses: {
          200: { description: `${modelName} deleted` },
          404: { description: `${modelName} not found`, schema: 'Error' },
          401: { description: 'Unauthorized', schema: 'Error' },
        },
        security: [{ bearerAuth: [] }],
      });
    },
  },
};

/**
 * Example JSDoc comments for common patterns
 * Copy these directly above your route handlers
 */
export const swaggerExamples = {
  /**
   * Authentication endpoint example
   */
  login: `
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: User login
 *     description: Authenticate user and return JWT token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: securePassword123
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
`,

  /**
   * Paginated list endpoint example
   */
  list: `
/**
 * @swagger
 * /api/users:
 *   get:
 *     tags: [Users]
 *     summary: List users
 *     description: Get paginated list of users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: page
 *         in: query
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: limit
 *         in: query
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *       - name: search
 *         in: query
 *         schema:
 *           type: string
 *         description: Search in name and email
 *     responses:
 *       200:
 *         description: Users retrieved
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedResponse'
 */
`,

  /**
   * File upload endpoint example
   */
  upload: `
/**
 * @swagger
 * /api/files/upload:
 *   post:
 *     tags: [Files]
 *     summary: Upload file
 *     description: Upload a single file
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: File uploaded
 *       400:
 *         description: Invalid file
 *       413:
 *         description: File too large
 */
`,
};
