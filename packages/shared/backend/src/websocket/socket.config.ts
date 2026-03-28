/**
 * Socket.io Server Configuration
 *
 * Configuration factory for Socket.io server with Redis adapter support.
 * Provides both Express HTTP server integration and NestJS gateway options.
 *
 * @example HTTP Server
 * ```typescript
 * import http from 'http';
 * import { createSocketServer } from '@boilerplate/shared-backend/websocket';
 *
 * const server = http.createServer();
 *
 * const io = await createSocketServer(server, {
 *   cors: {
 *     origin: 'http://localhost:3000',
 *     credentials: true,
 *   },
 * });
 * ```
 *
 * @example NestJS
 * ```typescript
 * import { createWebSocketGatewayOptions } from '@boilerplate/shared-backend/websocket';
 * import { WebSocketGateway, SubscribeMessage } from '@nestjs/websockets';
 *
 * const wsOptions = createWebSocketGatewayOptions({
 *   cors: { origin: 'http://localhost:3000', credentials: true },
 *   namespace: '/chat',
 * });
 *
 * @WebSocketGateway(wsOptions)
 * export class ChatGateway {
 *   @SubscribeMessage('message')
 *   handleMessage(client: any, payload: any) {
 *     return { event: 'message', data: payload };
 *   }
 * }
 * ```
 */

import type { Server as HttpServer } from 'http';
import type { SocketServerConfig } from '@boilerplate/types';

// ============================================
// Types
// ============================================

/**
 * Socket.io Server type (generic)
 */
export type SocketIOServer = unknown;

/**
 * Socket type
 */
export type Socket = unknown;

/**
 * Server options for socket.io
 */
export interface ServerOptions {
  cors?: {
    origin?:
      | string
      | string[]
      | boolean
      | ((origin: string, callback: (err: Error | null, allow: boolean) => void) => void);
    methods?: string[];
    credentials?: boolean;
  };
  path?: string;
  pingInterval?: number;
  pingTimeout?: number;
  transports?: ('polling' | 'websocket')[];
  allowEIO3?: boolean;
}

// ============================================
// Server Factory
// ============================================

/**
 * Create Socket.io server
 */
export async function createSocketServer(
  httpServer: HttpServer,
  config: SocketServerConfig = {},
): Promise<SocketIOServer> {
  const {
    cors = {
      origin: '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    path = '/socket.io',
    pingInterval = 25000,
    pingTimeout = 20000,
    redisAdapter,
  } = config;

  // Dynamic import of socket.io
  const socketIo = await import('socket.io');
  const Server = socketIo.Server;

  // Create server (remove generic type args for dynamic import compatibility)
  const io = new Server(httpServer, {
    cors,
    path,
    pingInterval,
    pingTimeout,
    transports: ['polling', 'websocket'],
    allowEIO3: true,
  });

  // Set up Redis adapter if configured
  if (redisAdapter) {
    const redisAdapterModule = await import('@socket.io/redis-adapter');
    io.adapter(redisAdapterModule.createAdapter(redisAdapter.pubClient, redisAdapter.subClient));
  }

  return io;
}

/**
 * Create Redis adapter clients
 */
export async function createRedisAdapterClients(redisUrl?: string): Promise<{
  pubClient: unknown;
  subClient: unknown;
}> {
  const ioredis = await import('ioredis');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Redis = (ioredis as any).default || ioredis;

  const connectionOptions = redisUrl || process.env['REDIS_URL'] || 'redis://localhost:6379';

  const pubClient = new Redis(connectionOptions);
  const subClient = pubClient.duplicate();

  return { pubClient, subClient };
}

/**
 * Create Socket.io server with Redis adapter for multi-instance deployments
 */
export async function createDistributedSocketServer(
  httpServer: HttpServer,
  config: SocketServerConfig & { redisUrl?: string } = {},
): Promise<SocketIOServer> {
  const { redisUrl, ...socketConfig } = config;
  const adapterClients = await createRedisAdapterClients(redisUrl);
  return createSocketServer(httpServer, {
    ...socketConfig,
    redisAdapter: adapterClients,
  });
}

// ============================================
// Default Options
// ============================================

/**
 * Get default CORS options
 */
export function getDefaultCorsOptions(allowedOrigins?: string[]): SocketServerConfig['cors'] {
  const origins = allowedOrigins || (process.env['ALLOWED_ORIGINS']?.split(',') ?? ['*']);

  return {
    origin: origins.length === 1 && origins[0] === '*' ? '*' : origins,
    methods: ['GET', 'POST'],
    credentials: true,
  };
}

/**
 * Get production-safe options
 */
export function getProductionOptions(): Partial<ServerOptions> {
  return {
    pingInterval: 25000,
    pingTimeout: 20000,
    transports: ['websocket', 'polling'],
    allowEIO3: false,
  };
}

// ============================================
// Health Check
// ============================================

/**
 * Check Socket.io server health
 */
export function getServerStats(io: SocketIOServer): {
  connected: number;
  rooms: number;
  namespaces: string[];
} {
  const server = io as {
    sockets: { sockets: Map<string, unknown> };
    of: (nsp: string) => { adapter: { rooms: Map<string, Set<string>> } };
    _nsps: Map<string, unknown>;
  };

  const mainNamespace = server.of('/');
  const rooms = mainNamespace.adapter.rooms;

  return {
    connected: server.sockets.sockets.size,
    rooms: rooms.size,
    namespaces: Array.from(server._nsps.keys()),
  };
}

// ============================================
// NestJS WebSocket Gateway Options
// ============================================

/**
 * Configuration for NestJS WebSocket gateway
 */
export interface WebSocketGatewayConfig {
  /** CORS configuration */
  cors?: {
    origin?: string | string[] | boolean;
    credentials?: boolean;
    methods?: string[];
  };
  /** Socket.IO namespace */
  namespace?: string;
  /** Socket.IO path */
  path?: string;
  /** Allowed transports */
  transports?: ('polling' | 'websocket')[];
  /** Ping interval in milliseconds */
  pingInterval?: number;
  /** Ping timeout in milliseconds */
  pingTimeout?: number;
  /** Allow Engine.IO v3 clients */
  allowEIO3?: boolean;
}

/**
 * NestJS WebSocket gateway metadata type.
 * Matches the shape expected by @WebSocketGateway() decorator.
 */
export interface NestGatewayMetadata {
  namespace?: string;
  path?: string;
  cors?: {
    origin?: string | string[] | boolean;
    credentials?: boolean;
    methods?: string[];
  };
  transports?: ('polling' | 'websocket')[];
  pingInterval?: number;
  pingTimeout?: number;
  allowEIO3?: boolean;
}

/**
 * Create configuration options for NestJS @WebSocketGateway() decorator.
 *
 * @example
 * ```typescript
 * import { createWebSocketGatewayOptions } from '@boilerplate/shared-backend/websocket';
 * import { WebSocketGateway, SubscribeMessage } from '@nestjs/websockets';
 *
 * const wsOptions = createWebSocketGatewayOptions({
 *   cors: { origin: 'http://localhost:3000', credentials: true },
 *   namespace: '/notifications',
 *   transports: ['websocket'],
 * });
 *
 * @WebSocketGateway(wsOptions)
 * export class NotificationsGateway {
 *   @SubscribeMessage('subscribe')
 *   handleSubscribe(client: any, payload: any) {
 *     return { event: 'subscribed', data: payload };
 *   }
 * }
 * ```
 */
export function createWebSocketGatewayOptions(
  config: WebSocketGatewayConfig = {},
): NestGatewayMetadata {
  const result: NestGatewayMetadata = {
    ...(config.namespace !== undefined && { namespace: config.namespace }),
    ...(config.path !== undefined && { path: config.path }),
    ...(config.cors !== undefined && { cors: config.cors }),
    ...(config.transports !== undefined && { transports: config.transports }),
    ...(config.pingInterval !== undefined && { pingInterval: config.pingInterval }),
    ...(config.pingTimeout !== undefined && { pingTimeout: config.pingTimeout }),
    ...(config.allowEIO3 !== undefined && { allowEIO3: config.allowEIO3 }),
  };

  return result;
}

/**
 * Get production-safe NestJS WebSocket gateway options
 */
export function getProductionGatewayOptions(allowedOrigins?: string[]): NestGatewayMetadata {
  const origins = allowedOrigins || (process.env['ALLOWED_ORIGINS']?.split(',') ?? ['*']);

  return createWebSocketGatewayOptions({
    cors: {
      origin: origins.length === 1 && origins[0] === '*' ? '*' : origins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 20000,
    allowEIO3: false,
  });
}
