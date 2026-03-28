/**
 * Rooms Manager
 *
 * Manages Socket.io rooms with presence tracking and metadata.
 *
 * @example
 * ```typescript
 * import { RoomsManager } from '@boilerplate/shared-backend/websocket';
 *
 * const rooms = new RoomsManager(io, {
 *   onJoin: async (socket, room) => {
 *     console.log(`${socket.id} joined ${room}`);
 *   },
 *   onLeave: async (socket, room) => {
 *     console.log(`${socket.id} left ${room}`);
 *   },
 * });
 *
 * // In connection handler
 * io.on('connection', (socket) => {
 *   socket.on('join', async (room, callback) => {
 *     const result = await rooms.join(socket, room);
 *     callback(result);
 *   });
 * });
 * ```
 */

import type { RoomInfo, SocketUser, BroadcastOptions } from '@boilerplate/types';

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
  join(room: string): Promise<void>;
  leave(room: string): Promise<void>;
  to(room: string): { emit(event: string, ...args: unknown[]): void };
  emit(event: string, ...args: unknown[]): void;
}

/**
 * Server-like interface
 */
interface ServerLike {
  to(room: string): { emit(event: string, ...args: unknown[]): void };
  in(room: string): {
    fetchSockets(): Promise<SocketLike[]>;
  };
}

/**
 * Rooms manager options
 */
export interface RoomsManagerOptions {
  /** Called when a socket joins a room */
  onJoin?: (socket: SocketLike, room: string) => Promise<void> | void;
  /** Called when a socket leaves a room */
  onLeave?: (socket: SocketLike, room: string) => Promise<void> | void;
  /** Authorization function */
  authorize?: (socket: SocketLike, room: string) => Promise<boolean> | boolean;
  /** Maximum rooms per socket */
  maxRoomsPerSocket?: number;
  /** Maximum members per room */
  maxMembersPerRoom?: number;
}

/**
 * Join result
 */
export interface JoinResult {
  success: boolean;
  error?: string;
  room?: RoomInfo;
}

/**
 * Room member info
 */
export interface RoomMember {
  socketId: string;
  userId?: string;
  user?: SocketUser;
  joinedAt: string;
}

// ============================================
// Rooms Manager
// ============================================

/**
 * Rooms Manager class
 */
export class RoomsManager {
  /**
   * Local-instance room metadata. With Socket.io Redis adapter,
   * room membership is synced automatically across instances.
   * This Map tracks supplementary metadata for rooms on THIS instance only.
   */
  private readonly roomMetadata: Map<string, RoomInfo> = new Map();

  /**
   * Local-instance room members. Tracks member details for sockets
   * connected to THIS instance. Use getMembersFromAdapter() for
   * cross-instance member listing.
   */
  private readonly roomMembers: Map<string, Map<string, RoomMember>> = new Map();

  constructor(
    private readonly io: ServerLike,
    private readonly options: RoomsManagerOptions = {},
  ) {
    this.options.maxRoomsPerSocket = options.maxRoomsPerSocket ?? 50;
    this.options.maxMembersPerRoom = options.maxMembersPerRoom ?? 1000;
  }

  /**
   * Join a room
   */
  async join(socket: SocketLike, room: string): Promise<JoinResult> {
    try {
      // Check authorization
      if (this.options.authorize) {
        const allowed = await this.options.authorize(socket, room);
        if (!allowed) {
          return { success: false, error: 'Access denied' };
        }
      }

      // Check socket room limit
      const socketRooms = socket.data.rooms || new Set();
      if (socketRooms.size >= (this.options.maxRoomsPerSocket || 50)) {
        return { success: false, error: 'Room limit exceeded' };
      }

      // Check room member limit
      const members = this.roomMembers.get(room);
      if (members && members.size >= (this.options.maxMembersPerRoom || 1000)) {
        return { success: false, error: 'Room is full' };
      }

      // Join the room
      await socket.join(room);

      // Update socket data
      if (!socket.data.rooms) {
        socket.data.rooms = new Set();
      }
      socket.data.rooms.add(room);

      // Track member with conditional spreading for exactOptionalPropertyTypes
      if (!this.roomMembers.has(room)) {
        this.roomMembers.set(room, new Map());
      }
      const userId = socket.data.user?.id;
      const user = socket.data.user;
      this.roomMembers.get(room)!.set(socket.id, {
        socketId: socket.id,
        ...(userId !== undefined && { userId }),
        ...(user !== undefined && { user }),
        joinedAt: new Date().toISOString(),
      });

      // Create room metadata if not exists
      if (!this.roomMetadata.has(room)) {
        this.roomMetadata.set(room, {
          id: room,
          type: this.determineRoomType(room),
          members: [],
          createdAt: new Date().toISOString(),
        });
      }

      // Update room members list
      const roomInfo = this.roomMetadata.get(room)!;
      const memberIds = Array.from(this.roomMembers.get(room)!.values())
        .map((m) => m.userId)
        .filter((id): id is string => !!id);
      roomInfo.members = [...new Set(memberIds)];

      // Call hook
      if (this.options.onJoin) {
        await this.options.onJoin(socket, room);
      }

      // Notify room members
      socket.to(room).emit('room:join', { room, user: socket.data.user });

      return { success: true, room: roomInfo };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join room',
      };
    }
  }

  /**
   * Leave a room
   */
  async leave(socket: SocketLike, room: string): Promise<void> {
    // Leave the room
    await socket.leave(room);

    // Update socket data
    socket.data.rooms?.delete(room);

    // Remove from members
    const members = this.roomMembers.get(room);
    if (members) {
      members.delete(socket.id);

      // Update room members list
      const roomInfo = this.roomMetadata.get(room);
      if (roomInfo) {
        const memberIds = Array.from(members.values())
          .map((m) => m.userId)
          .filter((id): id is string => !!id);
        roomInfo.members = [...new Set(memberIds)];
      }

      // Clean up empty room
      if (members.size === 0) {
        this.roomMembers.delete(room);
        this.roomMetadata.delete(room);
      }
    }

    // Call hook
    if (this.options.onLeave) {
      await this.options.onLeave(socket, room);
    }

    // Notify room members
    socket.to(room).emit('room:leave', { room, userId: socket.data.user?.id || socket.id });
  }

  /**
   * Leave all rooms (on disconnect)
   */
  async leaveAll(socket: SocketLike): Promise<void> {
    const rooms = Array.from(socket.data.rooms || []);
    for (const room of rooms) {
      await this.leave(socket, room);
    }
  }

  /**
   * Get room info
   */
  getRoom(room: string): RoomInfo | undefined {
    return this.roomMetadata.get(room);
  }

  /**
   * Get room members
   */
  getMembers(room: string): RoomMember[] {
    const members = this.roomMembers.get(room);
    return members ? Array.from(members.values()) : [];
  }

  /**
   * Get members from all instances via Socket.io adapter (cross-instance)
   */
  async getMembersFromAdapter(room: string): Promise<Array<{ socketId: string; userId?: string }>> {
    const sockets = await this.io.in(room).fetchSockets();
    return sockets.map((s) => ({
      socketId: s.id,
      ...(s.data.user?.id !== undefined && { userId: s.data.user.id }),
    }));
  }

  /**
   * Get all rooms
   */
  getRooms(): RoomInfo[] {
    return Array.from(this.roomMetadata.values());
  }

  /**
   * Broadcast to a room
   */
  broadcast<T>(room: string, event: string, data: T, options?: BroadcastOptions): void {
    let target = this.io.to(room);

    if (options?.rooms) {
      for (const r of options.rooms) {
        target = this.io.to(r) as typeof target;
      }
    }

    target.emit(event, data);
  }

  /**
   * Get sockets in a room
   */
  async getSockets(room: string): Promise<SocketLike[]> {
    return this.io.in(room).fetchSockets();
  }

  /**
   * Check if socket is in room
   */
  isInRoom(socket: SocketLike, room: string): boolean {
    return socket.data.rooms?.has(room) ?? false;
  }

  /**
   * Determine room type from name
   */
  private determineRoomType(room: string): RoomInfo['type'] {
    if (room.startsWith('private:')) return 'private';
    if (room.startsWith('dm:') || room.startsWith('direct:')) return 'direct';
    return 'public';
  }

  /**
   * Set room metadata
   */
  setRoomMetadata(room: string, metadata: Partial<RoomInfo>): void {
    const existing = this.roomMetadata.get(room);
    if (existing) {
      Object.assign(existing, metadata);
    }
  }
}

/**
 * Create rooms manager
 */
export function createRoomsManager(io: ServerLike, options?: RoomsManagerOptions): RoomsManager {
  return new RoomsManager(io, options);
}
