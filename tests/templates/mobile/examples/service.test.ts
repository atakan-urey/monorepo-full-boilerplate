/**
 * Example API Service Test
 *
 * Shows how to test API services with mocked fetch
 */

import { mockFetch, createMockResponse } from '../utils/test-utils';

// Example API service
interface User {
  id: string;
  name: string;
  email: string;
}

interface ApiResponse<T> {
  data: T;
  success: boolean;
}

class UserService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async getUser(id: string): Promise<User> {
    const response = await fetch(`${this.baseUrl}/users/${id}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch user: ${response.status}`);
    }

    const result: ApiResponse<User> = await response.json();
    return result.data;
  }

  async getUsers(): Promise<User[]> {
    const response = await fetch(`${this.baseUrl}/users`);

    if (!response.ok) {
      throw new Error(`Failed to fetch users: ${response.status}`);
    }

    const result: ApiResponse<User[]> = await response.json();
    return result.data;
  }

  async createUser(data: Omit<User, 'id'>): Promise<User> {
    const response = await fetch(`${this.baseUrl}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to create user: ${response.status}`);
    }

    const result: ApiResponse<User> = await response.json();
    return result.data;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User> {
    const response = await fetch(`${this.baseUrl}/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to update user: ${response.status}`);
    }

    const result: ApiResponse<User> = await response.json();
    return result.data;
  }

  async deleteUser(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/users/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete user: ${response.status}`);
    }
  }
}

describe('UserService', () => {
  const BASE_URL = 'http://localhost:3000/api';
  let service: UserService;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    service = new UserService(BASE_URL);
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  describe('getUser', () => {
    it('fetches a user by ID', async () => {
      const mockUser: User = { id: '1', name: 'John', email: 'john@test.com' };

      global.fetch = mockFetch({
        [`${BASE_URL}/users/1`]: {
          data: { data: mockUser, success: true },
        },
      });

      const user = await service.getUser('1');

      expect(user).toEqual(mockUser);
      expect(global.fetch).toHaveBeenCalledWith(`${BASE_URL}/users/1`);
    });

    it('throws error on failed request', async () => {
      global.fetch = mockFetch({
        [`${BASE_URL}/users/999`]: { data: { error: 'Not found' }, status: 404 },
      });

      await expect(service.getUser('999')).rejects.toThrow('Failed to fetch user: 404');
    });
  });

  describe('getUsers', () => {
    it('fetches all users', async () => {
      const mockUsers: User[] = [
        { id: '1', name: 'John', email: 'john@test.com' },
        { id: '2', name: 'Jane', email: 'jane@test.com' },
      ];

      global.fetch = mockFetch({
        [`${BASE_URL}/users`]: {
          data: { data: mockUsers, success: true },
        },
      });

      const users = await service.getUsers();

      expect(users).toEqual(mockUsers);
      expect(users).toHaveLength(2);
    });
  });

  describe('createUser', () => {
    it('creates a new user', async () => {
      const newUser = { name: 'New User', email: 'new@test.com' };
      const createdUser: User = { id: '3', ...newUser };

      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ data: createdUser, success: true }));

      const result = await service.createUser(newUser);

      expect(result).toEqual(createdUser);
      expect(global.fetch).toHaveBeenCalledWith(
        `${BASE_URL}/users`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        }),
      );
    });
  });

  describe('updateUser', () => {
    it('updates an existing user', async () => {
      const updates = { name: 'Updated Name' };
      const updatedUser: User = { id: '1', name: 'Updated Name', email: 'john@test.com' };

      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ data: updatedUser, success: true }));

      const result = await service.updateUser('1', updates);

      expect(result).toEqual(updatedUser);
      expect(global.fetch).toHaveBeenCalledWith(
        `${BASE_URL}/users/1`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify(updates),
        }),
      );
    });
  });

  describe('deleteUser', () => {
    it('deletes a user', async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ success: true }));

      await expect(service.deleteUser('1')).resolves.toBeUndefined();

      expect(global.fetch).toHaveBeenCalledWith(
        `${BASE_URL}/users/1`,
        expect.objectContaining({ method: 'DELETE' }),
      );
    });

    it('throws error on failed delete', async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ error: 'Forbidden' }, 403));

      await expect(service.deleteUser('1')).rejects.toThrow('Failed to delete user: 403');
    });
  });
});
