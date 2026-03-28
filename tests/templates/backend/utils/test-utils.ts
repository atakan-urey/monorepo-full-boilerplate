import supertest from 'supertest';
import { Application } from 'express';

/**
 * Test utilities for backend testing
 */

/**
 * Create authenticated request
 */
export function createAuthenticatedRequest(app: Application, token: string) {
  return supertest(app).set('Authorization', `Bearer ${token}`);
}

/**
 * Generate a mock JWT token for testing
 */
export function generateMockToken(payload: Record<string, unknown> = {}): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({
      sub: 'test-user-id',
      email: 'test@example.com',
      role: 'user',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
      ...payload,
    }),
  ).toString('base64url');
  const signature = 'test-signature';

  return `${header}.${body}.${signature}`;
}

/**
 * Wait for a condition to be true
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  timeout = 5000,
  interval = 100,
): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error(`Condition not met within ${timeout}ms`);
}

/**
 * Create a mock user object
 */
export function createMockUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'test-user-id',
    email: 'test@example.com',
    name: 'Test User',
    role: 'user',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * Clean up test data from database
 */
export async function cleanupTestData(
  models: Array<{ deleteMany: (filter: Record<string, unknown>) => Promise<unknown> }>,
): Promise<void> {
  for (const model of models) {
    await model.deleteMany({});
  }
}

/**
 * Generate random test data
 */
export function randomString(length = 10): string {
  return Math.random()
    .toString(36)
    .substring(2, 2 + length);
}

export function randomEmail(): string {
  return `test-${randomString(8)}@example.com`;
}

export function randomPhone(): string {
  return `+1${Math.floor(Math.random() * 9000000000 + 1000000000)}`;
}

/**
 * Expect response to have specific structure
 */
export function expectPaginatedResponse(body: Record<string, unknown>): void {
  expect(body).toHaveProperty('data');
  expect(body).toHaveProperty('total');
  expect(body).toHaveProperty('page');
  expect(body).toHaveProperty('limit');
  expect(body).toHaveProperty('totalPages');
  expect(Array.isArray(body.data)).toBe(true);
}

/**
 * Mock external service calls
 */
export function mockExternalService<T>(
  module: { [key: string]: (...args: unknown[]) => Promise<T> },
  method: string,
  response: T,
): jest.SpyInstance {
  return jest.spyOn(module, method).mockResolvedValue(response);
}
