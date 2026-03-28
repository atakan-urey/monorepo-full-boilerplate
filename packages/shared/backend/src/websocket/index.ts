/**
 * WebSocket Module
 *
 * Socket.io integration with JWT authentication, room management,
 * and presence tracking.
 *
 * @example HTTP Server
 * ```typescript
 * import http from 'http';
 * import {
 *   createSocketServer,
 *   createAuthMiddleware,
 *   SocketService,
 *   RoomsManager,
 * } from '@boilerplate/shared-backend/websocket';
 *
 * const server = http.createServer();
 *
 * // Create Socket.io server
 * const io = await createSocketServer(server, {
 *   cors: { origin: 'http://localhost:3000', credentials: true },
 * });
 *
 * // Add authentication middleware
 * io.use(createAuthMiddleware({
 *   secret: process.env.JWT_SECRET!,
 * }));
 *
 * // Create services
 * const socketService = new SocketService(io, { enablePresence: true });
 * const rooms = new RoomsManager(io);
 *
 * // Handle connections
 * io.on('connection', (socket) => {
 *   socketService.registerConnection(socket);
 *
 *   socket.on('join', async (room, callback) => {
 *     const result = await rooms.join(socket, room);
 *     callback(result);
 *   });
 *
 *   socket.on('message', (data) => {
 *     rooms.broadcast(data.room, 'message', data);
 *   });
 *
 *   socket.on('disconnect', () => {
 *     rooms.leaveAll(socket);
 *     socketService.unregisterConnection(socket);
 *   });
 * });
 *
 * server.listen(3000);
 * ```
 *
 * @module @boilerplate/shared-backend/websocket
 */

// Server Configuration
export {
  createSocketServer,
  createDistributedSocketServer,
  createRedisAdapterClients,
  getDefaultCorsOptions,
  getProductionOptions,
  getServerStats,
  // NestJS helpers
  createWebSocketGatewayOptions,
  getProductionGatewayOptions,
} from './socket.config';

export type {
  SocketIOServer,
  Socket,
  ServerOptions,
  // NestJS types
  WebSocketGatewayConfig,
  NestGatewayMetadata,
} from './socket.config';

// Middleware
export {
  createAuthMiddleware,
  createRateLimitMiddleware,
  createRoomAuthMiddleware,
  createLoggingMiddleware,
  createSocketError,
  SocketErrorCodes,
} from './socket.middleware';

export type {
  SocketMiddleware,
  AuthMiddlewareOptions,
  RateLimitMiddlewareOptions,
  RoomAuthOptions,
} from './socket.middleware';

// Rooms Manager
export { RoomsManager, createRoomsManager } from './rooms.manager';

export type { RoomsManagerOptions, JoinResult, RoomMember } from './rooms.manager';

// Socket Service
export { SocketService, createSocketService } from './socket.service';

export type { SocketServiceOptions } from './socket.service';

// Re-export types from @boilerplate/types
export type {
  // WebSocket types
  WebSocketMessageType,
  WebSocketState,
  WebSocketMessage,
  SubscribeMessage,
  PresenceInfo,
  TypingIndicator,
  RealtimeEvent,
  ChatMessage,
  ChatChannel,
  // Socket.io types
  SocketServerConfig,
  SocketUser,
  SocketConnectionData,
  RoomInfo,
  BroadcastOptions,
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
  NamespaceConfig,
} from '@boilerplate/types';
