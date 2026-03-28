/**
 * Apollo Server Configuration
 *
 * Provides Apollo Server middleware factory and NestJS-compatible configuration.
 *
 * @example NestJS
 * ```typescript
 * import { createGraphQLModuleOptions } from '@boilerplate/shared-backend/graphql';
 * import { GraphQLModule } from '@nestjs/graphql';
 * import { ApolloDriver } from '@nestjs/apollo';
 *
 * @Module({
 *   imports: [
 *     GraphQLModule.forRoot({
 *       driver: ApolloDriver,
 *       ...createGraphQLModuleOptions({
 *         autoSchemaFile: true,
 *         playground: true,
 *       }),
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
import type {
  ApolloServerConfig,
  GraphQLContext,
  GraphQLErrorExtensions,
} from '@boilerplate/types';

// Local type for GraphQL schema (to avoid requiring graphql peer dependency at build time)
type GraphQLSchemaType = unknown;

// ============================================
// Types
// ============================================

/**
 * Apollo middleware options
 */
export interface ApolloMiddlewareOptions extends ApolloServerConfig {
  /** GraphQL type definitions */
  typeDefs?: string | string[];
  /** GraphQL resolvers */
  resolvers?: Record<string, unknown>;
  /** Executable schema (alternative to typeDefs + resolvers) */
  schema?: GraphQLSchemaType;
}

/**
 * Generic HTTP middleware handler type.
 * Compatible with Express, Fastify, and other frameworks.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HttpMiddleware = (...args: any[]) => any;

/**
 * Apollo middleware result
 */
export interface ApolloMiddlewareResult {
  /** HTTP middleware handler */
  middleware: HttpMiddleware;
  /** Apollo Server instance */
  server: {
    start(): Promise<void>;
    stop(): Promise<void>;
  };
}

// ============================================
// Error Formatting
// ============================================

/**
 * Create a safe error formatter
 */
export function createErrorFormatter(options: { debug?: boolean } = {}) {
  return (formattedError: { message: string; extensions?: GraphQLErrorExtensions }) => {
    // In production, hide internal errors
    if (!options.debug) {
      // Check for internal errors
      const code = formattedError.extensions?.code;
      if (
        code === 'INTERNAL_SERVER_ERROR' ||
        !code ||
        formattedError.message.includes('Cannot query')
      ) {
        return {
          message: 'Internal server error',
          extensions: {
            code: 'INTERNAL_SERVER_ERROR',
            timestamp: new Date().toISOString(),
          },
        };
      }
    }

    return {
      ...formattedError,
      extensions: {
        ...formattedError.extensions,
        timestamp: new Date().toISOString(),
      },
    };
  };
}

// ============================================
// Apollo Middleware Factory
// ============================================

/**
 * Create Apollo Server middleware for Express
 */
export async function createApolloMiddleware(
  options: ApolloMiddlewareOptions,
): Promise<ApolloMiddlewareResult> {
  const {
    typeDefs,
    resolvers,
    schema: providedSchema,
    playground = process.env['NODE_ENV'] !== 'production',
    introspection = process.env['NODE_ENV'] !== 'production',
    debug = process.env['NODE_ENV'] !== 'production',
    // path and cors are part of ApolloServerConfig but handled externally
    path: _path = '/graphql',
    context,
    plugins = [],
    formatError,
    cors: _cors,
    cache,
  } = options;

  // Suppress unused variable warnings - these are config options
  void _path;
  void _cors;

  // Dynamic imports for optional peer dependencies
  const apolloServer = await import('@apollo/server');
  const ApolloServer = apolloServer.ApolloServer;
  const express4 = await import('@apollo/server/express4');
  const expressMiddleware = express4.expressMiddleware;
  const landingPage = await import('@apollo/server/plugin/landingPage/default');
  const ApolloServerPluginLandingPageLocalDefault =
    landingPage.ApolloServerPluginLandingPageLocalDefault;

  // Build schema if not provided
  let schema = providedSchema;
  if (!schema && typeDefs && resolvers) {
    const graphqlTools = await import('@graphql-tools/schema');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    schema = graphqlTools.makeExecutableSchema({ typeDefs, resolvers: resolvers as any });
  }

  if (!schema) {
    throw new Error('Either schema or typeDefs + resolvers must be provided');
  }

  // Build plugins
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const serverPlugins: any[] = [...plugins];

  // Add landing page in development
  if (playground) {
    serverPlugins.push(
      ApolloServerPluginLandingPageLocalDefault({
        embed: true,
        includeCookies: true,
      }),
    );
  }

  // Create Apollo Server

  const server = new ApolloServer({
    schema: schema as any,
    introspection,
    plugins: serverPlugins,
    formatError: (formatError || createErrorFormatter({ debug })) as any,
    cache: (cache || 'bounded') as any,
  });

  // Start server
  await server.start();

  // Create Express middleware
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const middleware = (expressMiddleware as any)(server, {
    context: context || (async () => ({}) as GraphQLContext),
  }) as HttpMiddleware;

  return {
    middleware,
    server: {
      start: () => server.start(),
      stop: () => server.stop(),
    },
  };
}

/**
 * Create Apollo Server with HTTP server drain plugin
 */
export async function createApolloServerWithDrain(
  httpServer: unknown,
  options: ApolloMiddlewareOptions,
): Promise<ApolloMiddlewareResult> {
  const drainPlugin = await import('@apollo/server/plugin/drainHttpServer');
  const ApolloServerPluginDrainHttpServer = drainPlugin.ApolloServerPluginDrainHttpServer;

  return createApolloMiddleware({
    ...options,
    plugins: [
      ...(options.plugins || []),
      ApolloServerPluginDrainHttpServer({ httpServer: httpServer as never }),
    ],
  });
}

// ============================================
// Health Check
// ============================================

/**
 * GraphQL health check data.
 * Returns a simple health check response object for use in any HTTP framework.
 */
export function getGraphQLHealthCheckResponse(): {
  status: string;
  service: string;
  timestamp: string;
} {
  return {
    status: 'healthy',
    service: 'graphql',
    timestamp: new Date().toISOString(),
  };
}

// ============================================
// Logging Plugin
// ============================================

/**
 * Create a logging plugin for Apollo Server
 */
export function createLoggingPlugin(logger: {
  info: (msg: string, meta?: unknown) => void;
  error: (msg: string, meta?: unknown) => void;
}) {
  return {
    async requestDidStart(requestContext: { request: { operationName?: string; query?: string } }) {
      const startTime = Date.now();
      const operationName = requestContext.request.operationName || 'anonymous';

      logger.info('GraphQL request started', {
        operationName,
        query: requestContext.request.query?.slice(0, 200),
      });

      return {
        async willSendResponse() {
          const duration = Date.now() - startTime;
          logger.info('GraphQL request completed', {
            operationName,
            duration,
          });
        },
        async didEncounterErrors(ctx: { errors: Array<{ message: string }> }) {
          logger.error('GraphQL errors', {
            operationName,
            errors: ctx.errors.map((e) => e.message),
          });
        },
      };
    },
  };
}

// ============================================
// NestJS GraphQL Module Options
// ============================================

/**
 * Options for NestJS GraphQL module configuration.
 * Compatible with @nestjs/graphql ApolloDriver.
 */
export interface GraphQLModuleConfigOptions {
  /** Auto-generate schema file from code-first approach */
  autoSchemaFile?: boolean | string;
  /** Enable GraphQL playground */
  playground?: boolean;
  /** Enable schema introspection */
  introspection?: boolean;
  /** Show debug info in errors */
  debug?: boolean;
  /** Context factory function */
  context?: (ctx: unknown) => unknown;
  /** Custom error formatter */
  formatError?: (error: { message: string; extensions?: GraphQLErrorExtensions }) => unknown;
  /** Additional driver-specific options */
  extra?: Record<string, unknown>;
}

/**
 * NestJS GraphQL module options return type.
 * Matches the shape expected by @nestjs/graphql ApolloDriver configuration.
 */
export interface NestGraphQLModuleOptions {
  autoSchemaFile: boolean | string;
  playground: boolean;
  introspection: boolean;
  context?: (ctx: unknown) => unknown;
  formatError?: (error: { message: string; extensions?: GraphQLErrorExtensions }) => unknown;
  [key: string]: unknown;
}

/**
 * Create configuration options for NestJS @nestjs/graphql ApolloDriver.
 *
 * @example
 * ```typescript
 * import { GraphQLModule } from '@nestjs/graphql';
 * import { ApolloDriver } from '@nestjs/apollo';
 * import { createGraphQLModuleOptions } from '@boilerplate/shared-backend/graphql';
 *
 * @Module({
 *   imports: [
 *     GraphQLModule.forRoot({
 *       driver: ApolloDriver,
 *       ...createGraphQLModuleOptions({
 *         autoSchemaFile: true,
 *         playground: true,
 *       }),
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
export function createGraphQLModuleOptions(
  options: GraphQLModuleConfigOptions = {},
): NestGraphQLModuleOptions {
  const isProduction = process.env['NODE_ENV'] === 'production';
  const debug = options.debug ?? !isProduction;

  const result: NestGraphQLModuleOptions = {
    autoSchemaFile: options.autoSchemaFile ?? true,
    playground: options.playground ?? !isProduction,
    introspection: options.introspection ?? !isProduction,
    ...(options.context !== undefined && { context: options.context }),
    ...(options.formatError !== undefined
      ? { formatError: options.formatError }
      : { formatError: createErrorFormatter({ debug }) }),
    ...options.extra,
  };

  return result;
}
