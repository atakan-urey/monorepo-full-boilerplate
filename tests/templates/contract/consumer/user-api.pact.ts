/**
 * Consumer Contract Test - User API
 *
 * Defines what the consumer (frontend) expects from the User API
 */

import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import path from 'path';

const { like, eachLike, integer, string, uuid, iso8601DateTimeWithMillis } = MatchersV3;

// Initialize Pact
const provider = new PactV3({
  consumer: 'WebApp',
  provider: 'UserService',
  dir: path.resolve(__dirname, '../pacts'),
  logLevel: 'warn',
});

// Mock API client (replace with your actual client)
const userApiClient = {
  baseUrl: '',
  async getUser(id: string) {
    const response = await fetch(`${this.baseUrl}/api/users/${id}`);
    return response.json();
  },
  async getUsers(page: number = 1) {
    const response = await fetch(`${this.baseUrl}/api/users?page=${page}`);
    return response.json();
  },
  async createUser(data: { email: string; name: string }) {
    const response = await fetch(`${this.baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  },
};

describe('User API Contract', () => {
  describe('GET /api/users/:id', () => {
    it('should return a user when user exists', async () => {
      // Arrange
      const expectedUser = {
        id: uuid('123e4567-e89b-12d3-a456-426614174000'),
        email: string('john@example.com'),
        name: string('John Doe'),
        role: string('user'),
        createdAt: iso8601DateTimeWithMillis('2024-01-01T00:00:00.000Z'),
        updatedAt: iso8601DateTimeWithMillis('2024-01-01T00:00:00.000Z'),
      };

      await provider
        .given('user with id 123e4567-e89b-12d3-a456-426614174000 exists')
        .uponReceiving('a request for user by id')
        .withRequest({
          method: 'GET',
          path: '/api/users/123e4567-e89b-12d3-a456-426614174000',
        })
        .willRespondWith({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: {
            success: true,
            data: expectedUser,
          },
        });

      // Act & Assert
      await provider.executeTest(async (mockServer) => {
        userApiClient.baseUrl = mockServer.url;
        const response = await userApiClient.getUser('123e4567-e89b-12d3-a456-426614174000');

        expect(response.success).toBe(true);
        expect(response.data.email).toBeDefined();
        expect(response.data.name).toBeDefined();
      });
    });

    it('should return 404 when user not found', async () => {
      await provider
        .given('user with id non-existent does not exist')
        .uponReceiving('a request for non-existent user')
        .withRequest({
          method: 'GET',
          path: '/api/users/non-existent',
        })
        .willRespondWith({
          status: 404,
          headers: { 'Content-Type': 'application/json' },
          body: {
            success: false,
            error: {
              code: string('USER_NOT_FOUND'),
              message: string('User not found'),
            },
          },
        });

      await provider.executeTest(async (mockServer) => {
        userApiClient.baseUrl = mockServer.url;

        try {
          await userApiClient.getUser('non-existent');
        } catch (error) {
          // Expected error
        }
      });
    });
  });

  describe('GET /api/users', () => {
    it('should return paginated list of users', async () => {
      const expectedUser = {
        id: uuid(),
        email: string('user@example.com'),
        name: string('User Name'),
        role: string('user'),
      };

      await provider
        .given('users exist in the system')
        .uponReceiving('a request for paginated users')
        .withRequest({
          method: 'GET',
          path: '/api/users',
          query: { page: '1', limit: '10' },
        })
        .willRespondWith({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: {
            success: true,
            data: eachLike(expectedUser),
            total: integer(100),
            page: integer(1),
            limit: integer(10),
            totalPages: integer(10),
          },
        });

      await provider.executeTest(async (mockServer) => {
        userApiClient.baseUrl = mockServer.url;
        const response = await fetch(`${mockServer.url}/api/users?page=1&limit=10`);
        const data = await response.json();

        expect(data.success).toBe(true);
        expect(Array.isArray(data.data)).toBe(true);
        expect(data.total).toBeDefined();
      });
    });
  });

  describe('POST /api/users', () => {
    it('should create a new user', async () => {
      const newUser = {
        email: 'newuser@example.com',
        name: 'New User',
      };

      await provider
        .given('user with email newuser@example.com does not exist')
        .uponReceiving('a request to create a new user')
        .withRequest({
          method: 'POST',
          path: '/api/users',
          headers: { 'Content-Type': 'application/json' },
          body: newUser,
        })
        .willRespondWith({
          status: 201,
          headers: { 'Content-Type': 'application/json' },
          body: {
            success: true,
            data: {
              id: uuid(),
              email: string(newUser.email),
              name: string(newUser.name),
              role: string('user'),
              createdAt: iso8601DateTimeWithMillis(),
            },
          },
        });

      await provider.executeTest(async (mockServer) => {
        userApiClient.baseUrl = mockServer.url;
        const response = await userApiClient.createUser(newUser);

        expect(response.success).toBe(true);
        expect(response.data.email).toBe(newUser.email);
      });
    });
  });
});
