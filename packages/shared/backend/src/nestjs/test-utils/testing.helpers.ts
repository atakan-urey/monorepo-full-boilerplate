/**
 * NestJS Testing Helpers
 *
 * Utilities for creating test modules and mock objects in NestJS tests.
 */

import { Test, type TestingModule } from '@nestjs/testing';
import type { ModuleMetadata, ExecutionContext, CallHandler } from '@nestjs/common';
import { of } from 'rxjs';

/**
 * Create a compiled NestJS testing module from metadata.
 *
 * @example
 * ```typescript
 * const module = await createTestingModule({
 *   controllers: [UserController],
 *   providers: [
 *     { provide: UserService, useValue: createMockService() },
 *   ],
 * });
 * const controller = module.get(UserController);
 * ```
 */
export async function createTestingModule(metadata: ModuleMetadata): Promise<TestingModule> {
  return Test.createTestingModule(metadata).compile();
}

/**
 * Create a mock TypeORM repository with all common methods stubbed.
 *
 * @example
 * ```typescript
 * const mockRepo = createMockRepository();
 * mockRepo.findOne.mockResolvedValue({ id: '1', name: 'Test' });
 * ```
 */
export function createMockRepository(): Record<string, jest.Mock> {
  return {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    softDelete: jest.fn(),
    restore: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
}

/**
 * Create a mock service with all common BaseService/BaseController methods stubbed.
 *
 * @example
 * ```typescript
 * const mockService = createMockService();
 * mockService.findById.mockResolvedValue({ id: '1', name: 'Test' });
 * ```
 */
export function createMockService(): Record<string, jest.Mock> {
  return {
    create: jest.fn(),
    findAll: jest.fn(),
    findAllPublic: jest.fn(),
    findById: jest.fn(),
    findByIdPublic: jest.fn(),
    findOne: jest.fn(),
    findOnePublic: jest.fn(),
    updateById: jest.fn(),
    softDelete: jest.fn(),
    hardDelete: jest.fn(),
    restore: jest.fn(),
    paginate: jest.fn(),
    paginatePublic: jest.fn(),
    paginateCursorPublic: jest.fn(),
    findByIdsPublic: jest.fn(),
    softDeleteMany: jest.fn(),
    restoreMany: jest.fn(),
    getPublicRelations: jest.fn().mockReturnValue([]),
  };
}

// ============================================
// Guard & Interceptor Test Helpers
// ============================================

export interface MockExecutionContextOptions {
  /** Request object. Default: { headers: {}, method: 'GET', url: '/' } */
  request?: Record<string, unknown>;
  /** Response object. Default: { statusCode: 200 } */
  response?: Record<string, unknown>;
  /** Handler function reference (for metadata reflection). Default: anonymous fn */
  handler?: (...args: unknown[]) => unknown;
  /** Class reference (for metadata reflection). Default: anonymous class */
  classRef?: new (...args: unknown[]) => unknown;
}

/**
 * Create a mock NestJS ExecutionContext for unit testing guards and interceptors.
 *
 * @example
 * ```typescript
 * const context = createMockExecutionContext({
 *   request: {
 *     headers: { authorization: 'Bearer test-token' },
 *     user: { userId: '1', role: 'admin' },
 *   },
 * });
 *
 * const guard = new AuthGuard(new Reflector());
 * expect(() => guard.canActivate(context)).not.toThrow();
 * ```
 */
export function createMockExecutionContext(
  options?: MockExecutionContextOptions,
): ExecutionContext {
  const request = options?.request ?? { headers: {}, method: 'GET', url: '/' };
  const response = options?.response ?? { statusCode: 200 };
  const handler = options?.handler ?? function defaultHandler() {};
  const classRef = options?.classRef ?? class DefaultClass {};

  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
      getNext: () => jest.fn(),
    }),
    getHandler: () => handler,
    getClass: () => classRef,
    getType: () => 'http' as const,
    getArgs: () => [request, response],
    getArgByIndex: (index: number) => [request, response][index],
    switchToRpc: jest.fn() as unknown as () => ReturnType<ExecutionContext['switchToRpc']>,
    switchToWs: jest.fn() as unknown as () => ReturnType<ExecutionContext['switchToWs']>,
  } as unknown as ExecutionContext;
}

/**
 * Create a mock NestJS CallHandler for unit testing interceptors.
 *
 * @param returnValue - Value the handler's Observable will emit. Default: { success: true }
 *
 * @example
 * ```typescript
 * const interceptor = new TransformInterceptor();
 * const context = createMockExecutionContext();
 * const handler = createMockCallHandler({ name: 'test' });
 *
 * interceptor.intercept(context, handler).subscribe((result) => {
 *   expect(result).toEqual({ success: true, data: { name: 'test' } });
 * });
 * ```
 */
export function createMockCallHandler(returnValue?: unknown): CallHandler {
  return {
    handle: () => of(returnValue ?? { success: true }),
  };
}

/**
 * Create a mock IRedisService for testing code that depends on Redis.
 *
 * @example
 * ```typescript
 * const mockRedis = createMockRedisService();
 * mockRedis.get.mockResolvedValue('cached-value');
 *
 * // Use in NestJS testing module:
 * { provide: REDIS_SERVICE_TOKEN, useValue: mockRedis }
 * ```
 */
export function createMockRedisService(): Record<string, jest.Mock> {
  return {
    isConnected: jest.fn().mockReturnValue(false),
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(1),
    exists: jest.fn().mockResolvedValue(false),
    setJSON: jest.fn().mockResolvedValue(undefined),
    getJSON: jest.fn().mockResolvedValue(null),
    incr: jest.fn().mockResolvedValue(1),
    ttl: jest.fn().mockResolvedValue(-1),
    delByPattern: jest.fn().mockResolvedValue(0),
    getInstance: jest.fn(),
  };
}
