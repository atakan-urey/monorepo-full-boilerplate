/**
 * WebSocket & Real-time Types - Shared across all platforms
 */

import type { ID } from './common';

/**
 * WebSocket message types
 */
export type WebSocketMessageType =
  | 'connect'
  | 'disconnect'
  | 'ping'
  | 'pong'
  | 'subscribe'
  | 'unsubscribe'
  | 'message'
  | 'notification'
  | 'presence'
  | 'typing'
  | 'error';

/**
 * WebSocket connection state
 */
export type WebSocketState = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

/**
 * Base WebSocket message
 */
export interface WebSocketMessage<T = unknown> {
  type: WebSocketMessageType;
  channel?: string;
  event?: string;
  data?: T;
  timestamp: number;
  id?: string;
}

/**
 * Subscribe message
 */
export interface SubscribeMessage {
  type: 'subscribe';
  channel: string;
  token?: string;
}

/**
 * Presence info
 */
export interface PresenceInfo {
  userId: ID;
  status: 'online' | 'away' | 'busy' | 'offline';
  lastSeen?: string;
  customStatus?: string;
}

/**
 * Typing indicator
 */
export interface TypingIndicator {
  userId: ID;
  channelId: ID;
  isTyping: boolean;
}

/**
 * Real-time event
 */
export interface RealtimeEvent<T = unknown> {
  event: string;
  channel: string;
  data: T;
  senderId?: ID;
  timestamp: number;
}

/**
 * Chat message (example real-time entity)
 */
export interface ChatMessage {
  id: ID;
  channelId: ID;
  senderId: ID;
  content: string;
  type: 'text' | 'image' | 'file' | 'system';
  attachments?: Array<{
    type: string;
    url: string;
    name?: string;
    size?: number;
  }>;
  replyTo?: ID;
  readBy?: ID[];
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string;
}

/**
 * Chat channel
 */
export interface ChatChannel {
  id: ID;
  type: 'direct' | 'group' | 'channel';
  name?: string;
  avatar?: string;
  members: ID[];
  lastMessage?: ChatMessage;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * WebSocket hook state (for frontend/mobile)
 */
export interface UseWebSocketState {
  state: WebSocketState;
  lastMessage: WebSocketMessage | null;
  error: Error | null;
}

/**
 * WebSocket hook actions
 */
export interface UseWebSocketActions {
  connect: () => void;
  disconnect: () => void;
  send: <T>(message: WebSocketMessage<T>) => void;
  subscribe: (channel: string) => void;
  unsubscribe: (channel: string) => void;
}

// ============================================
// Socket.io Server Types
// ============================================

/**
 * Socket.io server configuration
 */
export interface SocketServerConfig {
  /** CORS options */
  cors?: {
    origin?: string | string[] | boolean;
    methods?: string[];
    credentials?: boolean;
  };
  /** Path for socket.io endpoint */
  path?: string;
  /** Ping interval in ms */
  pingInterval?: number;
  /** Ping timeout in ms */
  pingTimeout?: number;
  /** Enable Redis adapter for scaling */
  redisAdapter?: {
    pubClient: unknown;
    subClient: unknown;
  };
  /** JWT authentication options */
  auth?: {
    secret: string;
    algorithms?: string[];
  };
}

/**
 * Authenticated socket user
 */
export interface SocketUser {
  id: string;
  email?: string;
  role?: string;
  permissions?: string[];
}

/**
 * Socket connection data
 */
export interface SocketConnectionData {
  socketId: string;
  userId?: string;
  user?: SocketUser;
  rooms: string[];
  connectedAt: string;
  lastActivity: string;
  userAgent?: string;
  ip?: string;
}

/**
 * Room info
 */
export interface RoomInfo {
  id: string;
  name?: string;
  type: 'private' | 'public' | 'direct';
  members: string[];
  createdAt: string;
  metadata?: Record<string, unknown>;
}

/**
 * Broadcast options
 */
export interface BroadcastOptions {
  /** Rooms to broadcast to */
  rooms?: string[];
  /** Sockets to exclude */
  except?: string[];
  /** Whether to include sender */
  includeSelf?: boolean;
}

/**
 * Socket event types for server
 */
export interface ServerToClientEvents {
  message: (data: WebSocketMessage) => void;
  notification: (data: { title: string; body: string; data?: unknown }) => void;
  presence: (data: PresenceInfo) => void;
  typing: (data: TypingIndicator) => void;
  'room:join': (data: { room: string; user: SocketUser }) => void;
  'room:leave': (data: { room: string; userId: string }) => void;
  error: (data: { code: string; message: string }) => void;
}

/**
 * Socket event types from client
 */
export interface ClientToServerEvents {
  message: (data: WebSocketMessage, callback?: (ack: { success: boolean }) => void) => void;
  join: (room: string, callback?: (ack: { success: boolean; error?: string }) => void) => void;
  leave: (room: string) => void;
  typing: (data: { room: string; isTyping: boolean }) => void;
  presence: (status: PresenceInfo['status']) => void;
}

/**
 * Inter-server events (for Redis adapter)
 */
export interface InterServerEvents {
  ping: () => void;
}

/**
 * Socket data stored on each socket
 */
export interface SocketData {
  user?: SocketUser;
  authenticatedAt?: string;
  rooms: Set<string>;
}

/**
 * Namespace configuration
 */
export interface NamespaceConfig {
  /** Namespace path (e.g., '/chat', '/notifications') */
  path: string;
  /** Middleware to apply */
  middleware?: Array<(socket: unknown, next: (err?: Error) => void) => void>;
  /** Connection handler */
  onConnection?: (socket: unknown) => void;
  /** Disconnection handler */
  onDisconnection?: (socket: unknown, reason: string) => void;
}
