/**
 * Socket Service
 *
 * High-level service for managing Socket.io connections, broadcasting,
 * and presence tracking.
 *
 * @example
 * ```typescript
 * import { SocketService } from '@boilerplate/shared-backend/websocket';
 *
 * const socketService = new SocketService(io, {
 *   redis: redisClient,
 *   presenceTimeout: 30000,
 * });
 *
 * // Track user presence
 * socketService.setUserOnline('user123');
 *
 * // Broadcast to user's devices
 * socketService.sendToUser('user123', 'notification', { title: 'Hello!' });
 *
 * // Broadcast to room
 * socketService.broadcastToRoom('chat:general', 'message', { text: 'Hi!' });
 * ```
 */

import type { SocketConnectionData, PresenceInfo, SocketUser } from '@boilerplate/types';

// ============================================
// Types
// ============================================

/**
 * Socket-like interface
 */
interface SocketLike {
  id: string;
  data: {
    user?: SocketUser;
    rooms?: Set<string>;
  };
  handshake: {
    address?: string;
    headers?: Record<string, string | undefined>;
  };
  join(room: string): Promise<void>;
  emit(event: string, ...args: unknown[]): void;
  disconnect(close?: boolean): void;
}

/**
 * Server-like interface
 */
interface ServerLike {
  sockets: {
    sockets: Map<string, SocketLike>;
  };
  to(room: string): { emit(event: string, ...args: unknown[]): void };
  in(room: string): { fetchSockets(): Promise<SocketLike[]> };
  emit(event: string, ...args: unknown[]): void;
}

/**
 * Redis-like interface
 */
interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode?: string, duration?: number): Promise<void>;
  setex(key: string, seconds: number, value: string): Promise<void>;
  del(key: string): Promise<void>;
  keys(pattern: string): Promise<string[]>;
  sadd(key: string, ...members: string[]): Promise<number>;
  srem(key: string, ...members: string[]): Promise<number>;
  smembers(key: string): Promise<string[]>;
}

/**
 * Socket service options
 */
export interface SocketServiceOptions {
  /** Redis client for distributed features */
  redis?: RedisLike;
  /** Presence timeout in ms */
  presenceTimeout?: number;
  /** Key prefix for Redis */
  keyPrefix?: string;
  /** Enable presence tracking */
  enablePresence?: boolean;
}

// ============================================
// Socket Service
// ============================================

/**
 * Socket Service class
 */
export class SocketService {
  private readonly keyPrefix: string;
  private readonly presenceTimeout: number;
  private readonly enablePresence: boolean;
  private readonly connections: Map<string, SocketConnectionData> = new Map();

  constructor(
    private readonly io: ServerLike,
    private readonly options: SocketServiceOptions = {},
  ) {
    this.keyPrefix = options.keyPrefix || 'socket';
    this.presenceTimeout = options.presenceTimeout || 30000;
    this.enablePresence = options.enablePresence ?? true;
  }

  /**
   * Register a connection
   */
  async registerConnection(socket: SocketLike): Promise<void> {
    const userId = socket.data.user?.id;
    const user = socket.data.user;
    const userAgent = socket.handshake.headers?.['user-agent'];
    const ip = socket.handshake.address;

    // Use conditional spreading for exactOptionalPropertyTypes compliance
    const connectionData: SocketConnectionData = {
      socketId: socket.id,
      ...(userId !== undefined && { userId }),
      ...(user !== undefined && { user }),
      rooms: [],
      connectedAt: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
      ...(userAgent !== undefined && { userAgent }),
      ...(ip !== undefined && { ip }),
    };

    this.connections.set(socket.id, connectionData);

    if (socket.data.user?.id) {
      const uid = socket.data.user.id;

      // Track user sockets in Redis for cross-instance awareness
      try {
        if (this.options.redis) {
          await this.options.redis.sadd(`${this.keyPrefix}:user-sockets:${uid}`, socket.id);
        }
      } catch (_error) {
        // Log but don't fail the connection
        void _error;
      }

      // Join user's private room (works cross-instance with Redis adapter)
      await socket.join(`user:${uid}`);

      if (this.enablePresence) {
        try {
          await this.setUserOnline(uid);
        } catch (_error) {
          // Log but don't fail the connection
          void _error;
        }
      }
    }
  }

  /**
   * Unregister a connection
   */
  async unregisterConnection(socket: SocketLike): Promise<void> {
    const userId = socket.data.user?.id;
    this.connections.delete(socket.id);

    if (userId && this.options.redis) {
      try {
        await this.options.redis.srem(`${this.keyPrefix}:user-sockets:${userId}`, socket.id);
        const remaining = await this.options.redis.smembers(
          `${this.keyPrefix}:user-sockets:${userId}`,
        );
        if (remaining.length === 0) {
          if (this.enablePresence) {
            await this.setUserOffline(userId);
          }
        }
      } catch (_error) {
        // Log but don't break the disconnection flow
        void _error;
      }
    }
  }

  /**
   * Get connection data
   */
  getConnection(socketId: string): SocketConnectionData | undefined {
    return this.connections.get(socketId);
  }

  /**
   * Get user's socket IDs (cross-instance via Redis)
   */
  async getUserSockets(userId: string): Promise<string[]> {
    if (this.options.redis) {
      return this.options.redis.smembers(`${this.keyPrefix}:user-sockets:${userId}`);
    }
    return [];
  }

  /**
   * Check if user is online (cross-instance via Redis)
   */
  async isUserOnline(userId: string): Promise<boolean> {
    if (this.options.redis) {
      const members = await this.options.redis.smembers(`${this.keyPrefix}:user-sockets:${userId}`);
      return members.length > 0;
    }
    return false;
  }

  /**
   * Get all online user IDs (cross-instance via Redis Set)
   */
  async getOnlineUsers(): Promise<string[]> {
    if (this.options.redis) {
      return this.options.redis.smembers(`${this.keyPrefix}:online-users`);
    }
    return [];
  }

  /**
   * Get total connection count
   */
  getConnectionCount(): number {
    return this.connections.size;
  }

  /**
   * Update last activity
   */
  updateActivity(socketId: string): void {
    const connection = this.connections.get(socketId);
    if (connection) {
      connection.lastActivity = new Date().toISOString();
    }
  }

  // ============================================
  // Presence
  // ============================================

  /**
   * Set user as online
   */
  async setUserOnline(userId: string): Promise<void> {
    const presence: PresenceInfo = {
      userId,
      status: 'online',
      lastSeen: new Date().toISOString(),
    };

    // Store in Redis if available
    if (this.options.redis) {
      await this.options.redis.setex(
        `${this.keyPrefix}:presence:${userId}`,
        Math.ceil(this.presenceTimeout / 1000),
        JSON.stringify(presence),
      );
      await this.options.redis.sadd(`${this.keyPrefix}:online-users`, userId);
    }

    // Broadcast presence
    this.io.emit('presence', presence);
  }

  /**
   * Set user as offline
   */
  async setUserOffline(userId: string): Promise<void> {
    const presence: PresenceInfo = {
      userId,
      status: 'offline',
      lastSeen: new Date().toISOString(),
    };

    // Remove from Redis
    if (this.options.redis) {
      await this.options.redis.del(`${this.keyPrefix}:presence:${userId}`);
      await this.options.redis.srem(`${this.keyPrefix}:online-users`, userId);
    }

    // Broadcast presence
    this.io.emit('presence', presence);
  }

  /**
   * Update user presence status
   */
  async updatePresence(userId: string, status: PresenceInfo['status']): Promise<void> {
    const presence: PresenceInfo = {
      userId,
      status,
      lastSeen: new Date().toISOString(),
    };

    if (this.options.redis) {
      await this.options.redis.setex(
        `${this.keyPrefix}:presence:${userId}`,
        Math.ceil(this.presenceTimeout / 1000),
        JSON.stringify(presence),
      );
    }

    this.io.emit('presence', presence);
  }

  /**
   * Get user presence (cross-instance via Redis)
   */
  async getPresence(userId: string): Promise<PresenceInfo | null> {
    if (this.options.redis) {
      const data = await this.options.redis.get(`${this.keyPrefix}:presence:${userId}`);
      if (data) {
        return JSON.parse(data) as PresenceInfo;
      }
    }
    return null;
  }

  // ============================================
  // Broadcasting
  // ============================================

  /**
   * Send event to a specific socket
   */
  sendToSocket(socketId: string, event: string, data: unknown): boolean {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit(event, data);
      return true;
    }
    return false;
  }

  /**
   * Send event to all of user's sockets (cross-instance via room-based emit)
   */
  sendToUser(userId: string, event: string, data: unknown): void {
    // Room-based emit works cross-instance with Redis adapter
    this.io.to(`user:${userId}`).emit(event, data);
  }

  /**
   * Broadcast to a room
   */
  broadcastToRoom(room: string, event: string, data: unknown): void {
    this.io.to(room).emit(event, data);
  }

  /**
   * Broadcast to multiple rooms
   */
  broadcastToRooms(rooms: string[], event: string, data: unknown): void {
    for (const room of rooms) {
      this.io.to(room).emit(event, data);
    }
  }

  /**
   * Broadcast to all connected sockets
   */
  broadcastAll(event: string, data: unknown): void {
    this.io.emit(event, data);
  }

  /**
   * Broadcast to all online users (cross-instance via Redis adapter)
   */
  broadcastToOnlineUsers(event: string, data: unknown): void {
    this.io.emit(event, data);
  }

  // ============================================
  // Room Management
  // ============================================

  /**
   * Get sockets in a room
   */
  async getSocketsInRoom(room: string): Promise<SocketLike[]> {
    return this.io.in(room).fetchSockets();
  }

  /**
   * Get user IDs in a room
   */
  async getUsersInRoom(room: string): Promise<string[]> {
    const sockets = await this.getSocketsInRoom(room);
    const userIds = sockets.map((s) => s.data.user?.id).filter((id): id is string => !!id);
    return [...new Set(userIds)];
  }

  // ============================================
  // Disconnect
  // ============================================

  /**
   * Disconnect a specific socket
   */
  disconnectSocket(socketId: string): boolean {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.disconnect(true);
      return true;
    }
    return false;
  }

  /**
   * Disconnect all of user's sockets on this instance
   */
  disconnectUser(userId: string): number {
    let disconnected = 0;
    // Can only disconnect sockets on this instance
    for (const [socketId, conn] of this.connections) {
      if (conn.userId === userId) {
        if (this.disconnectSocket(socketId)) {
          disconnected++;
        }
      }
    }
    return disconnected;
  }

  // ============================================
  // Stats
  // ============================================

  /**
   * Get service statistics (local instance only)
   */
  getStats(): {
    instanceConnections: number;
  } {
    return {
      instanceConnections: this.connections.size,
    };
  }
}

/**
 * Create socket service
 */
export function createSocketService(io: ServerLike, options?: SocketServiceOptions): SocketService {
  return new SocketService(io, options);
}
