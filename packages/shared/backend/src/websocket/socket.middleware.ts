/**
 * Socket.io Middleware
 *
 * Authentication and authorization middleware for Socket.io connections.
 *
 * @example
 * ```typescript
 * import { createAuthMiddleware, createRateLimitMiddleware } from '@boilerplate/shared-backend/websocket';
 *
 * io.use(createAuthMiddleware({
 *   secret: process.env.JWT_SECRET!,
 *   optional: false,
 * }));
 *
 * io.use(createRateLimitMiddleware({
 *   points: 10,
 *   duration: 1,
 * }));
 * ```
 */

import type { SocketUser, SocketData } from '@boilerplate/types';

// ============================================
// Types
// ============================================

/**
 * Socket-like interface
 */
interface SocketLike {
  id: string;
  handshake: {
    auth?: { token?: string };
    headers?: Record<string, string | undefined>;
    query?: Record<string, string | undefined>;
    address?: string;
  };
  data: SocketData;
  disconnect(close?: boolean): void;
}

/**
 * Middleware next function
 */
type NextFunction = (err?: Error) => void;

/**
 * Socket middleware function
 */
export type SocketMiddleware = (socket: SocketLike, next: NextFunction) => void | Promise<void>;

/**
 * Auth middleware options
 */
export interface AuthMiddlewareOptions {
  /** JWT secret */
  secret: string;
  /** JWT algorithms */
  algorithms?: string[];
  /** Allow unauthenticated connections */
  optional?: boolean;
  /** Custom token extractor */
  extractToken?: (socket: SocketLike) => string | undefined;
  /** Custom user extractor from payload */
  extractUser?: (payload: Record<string, unknown>) => SocketUser;
}

/**
 * Rate limit middleware options
 */
export interface RateLimitMiddlewareOptions {
  /** Max connections per duration */
  points: number;
  /** Duration in seconds */
  duration: number;
  /** Key generator (default: IP address) */
  keyGenerator?: (socket: SocketLike) => string;
  /** Redis client for distributed rate limiting */
  redisClient?: unknown;
}

/**
 * Redis interface for sorted set rate limiting operations
 */
interface RateLimitRedisLike {
  zRemRangeByScore(key: string, min: number, max: number): Promise<number>;
  zAdd(key: string, score: number, member: string): Promise<number>;
  zCount(key: string, min: number, max: number): Promise<number>;
  expire(key: string, seconds: number): Promise<boolean>;
}

// ============================================
// Auth Middleware
// ============================================

/**
 * Create JWT authentication middleware
 */
export function createAuthMiddleware(options: AuthMiddlewareOptions): SocketMiddleware {
  const { secret, algorithms = ['HS256'], optional = false, extractToken, extractUser } = options;

  return async (socket, next) => {
    try {
      // Extract token using bracket notation for index signatures
      const token = extractToken
        ? extractToken(socket)
        : socket.handshake.auth?.token ||
          socket.handshake.headers?.['authorization']?.replace('Bearer ', '') ||
          socket.handshake.query?.['token'];

      if (!token) {
        if (optional) {
          // Use delete instead of assigning undefined for exactOptionalPropertyTypes
          delete (socket.data as { user?: SocketUser }).user;
          socket.data.rooms = new Set();
          return next();
        }
        return next(new Error('Authentication required'));
      }

      // Verify token - cast algorithms to the proper type
      const jwt = await import('jsonwebtoken');
      type Algorithm =
        | 'HS256'
        | 'HS384'
        | 'HS512'
        | 'RS256'
        | 'RS384'
        | 'RS512'
        | 'ES256'
        | 'ES384'
        | 'ES512'
        | 'PS256'
        | 'PS384'
        | 'PS512';
      const payload = jwt.verify(token, secret, {
        algorithms: algorithms as Algorithm[],
      }) as Record<string, unknown>;

      // Extract user from payload using bracket notation
      const userId = (payload['sub'] || payload['userId'] || payload['id']) as string;
      const email = payload['email'] as string | undefined;
      const role = payload['role'] as string | undefined;
      const permissions = payload['permissions'] as string[] | undefined;

      // Use conditional spreading for optional properties
      const user: SocketUser = extractUser
        ? extractUser(payload)
        : {
            id: userId,
            ...(email !== undefined && { email }),
            ...(role !== undefined && { role }),
            ...(permissions !== undefined && { permissions }),
          };

      if (!user.id) {
        return next(new Error('Invalid token payload'));
      }

      // Attach user to socket
      socket.data.user = user;
      socket.data.authenticatedAt = new Date().toISOString();
      socket.data.rooms = new Set();

      next();
    } catch (error) {
      if (optional) {
        // Don't set user property - leave it undefined by not setting it
        delete (socket.data as { user?: SocketUser }).user;
        socket.data.rooms = new Set();
        return next();
      }

      if (error instanceof Error) {
        if (error.name === 'TokenExpiredError') {
          return next(new Error('Token expired'));
        }
        if (error.name === 'JsonWebTokenError') {
          return next(new Error('Invalid token'));
        }
      }

      next(new Error('Authentication failed'));
    }
  };
}

// ============================================
// Rate Limit Middleware
// ============================================

/**
 * Create rate limiting middleware for connections (Redis-backed for multi-instance)
 */
export function createRateLimitMiddleware(options: RateLimitMiddlewareOptions): SocketMiddleware {
  const {
    points,
    duration,
    keyGenerator = (socket) => socket.handshake.address || 'unknown',
    redisClient,
  } = options;

  return async (socket, next) => {
    const key = `ws:rl:${keyGenerator(socket)}`;

    if (redisClient) {
      try {
        const redis = redisClient as RateLimitRedisLike;
        const now = Date.now();
        const windowStart = now - duration * 1000;

        // Sliding window rate limiting with sorted sets
        await redis.zRemRangeByScore(key, 0, windowStart);
        await redis.zAdd(key, now, `${now}:${Math.random()}`);
        const count = await redis.zCount(key, windowStart, now);
        await redis.expire(key, duration);

        if (count > points) {
          return next(new Error('Too many connections'));
        }
      } catch {
        // Redis error — pass through in degraded mode
      }
    }

    next();
  };
}

// ============================================
// Room Authorization Middleware
// ============================================

/**
 * Room authorization options
 */
export interface RoomAuthOptions {
  /** Check if user can join room */
  canJoin: (user: SocketUser | undefined, room: string) => Promise<boolean> | boolean;
  /** Prefix for authorized rooms (e.g., 'user:', 'private:') */
  authorizedPrefixes?: string[];
}

/**
 * Create room authorization middleware
 */
export function createRoomAuthMiddleware(
  options: RoomAuthOptions,
): (socket: SocketLike, room: string) => Promise<boolean> {
  const { canJoin, authorizedPrefixes = [] } = options;

  return async (socket, room) => {
    // Public rooms (no prefix restrictions)
    const isPublic = !authorizedPrefixes.some((prefix) => room.startsWith(prefix));
    if (isPublic) {
      return true;
    }

    // Check custom authorization
    return canJoin(socket.data.user, room);
  };
}

// ============================================
// Logging Middleware
// ============================================

/**
 * Logger interface
 */
interface Logger {
  info: (message: string, meta?: Record<string, unknown>) => void;
  warn: (message: string, meta?: Record<string, unknown>) => void;
  error: (message: string, meta?: Record<string, unknown>) => void;
}

/**
 * Create logging middleware
 */
export function createLoggingMiddleware(logger: Logger): SocketMiddleware {
  return (socket, next) => {
    logger.info('Socket connection attempt', {
      socketId: socket.id,
      address: socket.handshake.address,
      userAgent: socket.handshake.headers?.['user-agent'],
    });

    next();
  };
}

// ============================================
// Error Handling
// ============================================

/**
 * Socket error codes
 */
export const SocketErrorCodes = {
  AUTHENTICATION_REQUIRED: 'AUTHENTICATION_REQUIRED',
  AUTHENTICATION_FAILED: 'AUTHENTICATION_FAILED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  RATE_LIMITED: 'RATE_LIMITED',
  ROOM_ACCESS_DENIED: 'ROOM_ACCESS_DENIED',
  INVALID_MESSAGE: 'INVALID_MESSAGE',
} as const;

/**
 * Create socket error
 */
export function createSocketError(code: keyof typeof SocketErrorCodes, message?: string): Error {
  const error = new Error(message || code);
  (error as Error & { code: string }).code = SocketErrorCodes[code];
  return error;
}
