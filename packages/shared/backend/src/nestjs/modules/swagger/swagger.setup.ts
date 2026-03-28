/**
 * Swagger Setup Helper (NestJS)
 *
 * Configures Swagger/OpenAPI documentation for NestJS applications.
 */

import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export interface SwaggerSetupOptions {
  title: string;
  description?: string;
  version?: string;
  path?: string;
  tags?: Array<{ name: string; description?: string }>;
  servers?: Array<{ url: string; description?: string }>;
  enableInProduction?: boolean;
}

/**
 * Setup Swagger UI for a NestJS application.
 *
 * By default, Swagger is disabled in production unless `enableInProduction` is true.
 *
 * @example
 * ```typescript
 * const app = await NestFactory.create(AppModule);
 * setupNestSwagger(app, {
 *   title: 'My API',
 *   description: 'API documentation',
 *   version: '1.0.0',
 *   tags: [{ name: 'Users', description: 'User management' }],
 * });
 * ```
 */
export function setupNestSwagger(app: INestApplication, options: SwaggerSetupOptions): void {
  const {
    title,
    description,
    version = '1.0.0',
    path = 'api-docs',
    tags = [],
    servers = [],
    enableInProduction = false,
  } = options;

  // Skip in production unless explicitly enabled
  if (process.env['NODE_ENV'] === 'production' && !enableInProduction) {
    return;
  }

  const builder = new DocumentBuilder().setTitle(title).setVersion(version).addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      name: 'Authorization',
      in: 'header',
    },
    'access-token',
  );

  if (description) {
    builder.setDescription(description);
  }

  for (const tag of tags) {
    if (tag.description) {
      builder.addTag(tag.name, tag.description);
    } else {
      builder.addTag(tag.name);
    }
  }

  for (const server of servers) {
    if (server.description) {
      builder.addServer(server.url, server.description);
    } else {
      builder.addServer(server.url);
    }
  }

  const config = builder.build();
  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup(path, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
    },
  });
}
