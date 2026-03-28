/**
 * Mobile Test Utilities
 *
 * Helper functions for React Native testing
 */

import { act, waitFor } from '@testing-library/react-native';

/**
 * Wait for all pending promises to resolve
 */
export async function flushPromises(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
}

/**
 * Wait for a condition to be true
 */
export async function waitForCondition(condition: () => boolean, timeout = 5000): Promise<void> {
  const startTime = Date.now();

  while (!condition()) {
    if (Date.now() - startTime > timeout) {
      throw new Error('Condition not met within timeout');
    }
    await flushPromises();
  }
}

/**
 * Create a mock navigation object
 */
export function createMockNavigation() {
  return {
    navigate: jest.fn(),
    goBack: jest.fn(),
    reset: jest.fn(),
    setParams: jest.fn(),
    dispatch: jest.fn(),
    isFocused: jest.fn(() => true),
    canGoBack: jest.fn(() => true),
    getParent: jest.fn(),
    getState: jest.fn(() => ({
      index: 0,
      key: 'stack-1',
      routeNames: ['Home'],
      routes: [{ key: 'Home-1', name: 'Home' }],
    })),
  };
}

/**
 * Create a mock route object
 */
export function createMockRoute<T extends Record<string, unknown>>(params?: T) {
  return {
    key: 'test-route',
    name: 'TestScreen',
    params: params ?? {},
  };
}

/**
 * Mock AsyncStorage with predefined data
 */
export function mockAsyncStorage(initialData: Record<string, string> = {}) {
  const storage = new Map(Object.entries(initialData));

  return {
    getItem: jest.fn((key: string) => Promise.resolve(storage.get(key) ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      storage.set(key, value);
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      storage.delete(key);
      return Promise.resolve();
    }),
    clear: jest.fn(() => {
      storage.clear();
      return Promise.resolve();
    }),
    getAllKeys: jest.fn(() => Promise.resolve([...storage.keys()])),
    multiGet: jest.fn((keys: string[]) =>
      Promise.resolve(keys.map((key) => [key, storage.get(key) ?? null])),
    ),
    multiSet: jest.fn((keyValuePairs: [string, string][]) => {
      keyValuePairs.forEach(([key, value]) => storage.set(key, value));
      return Promise.resolve();
    }),
    multiRemove: jest.fn((keys: string[]) => {
      keys.forEach((key) => storage.delete(key));
      return Promise.resolve();
    }),
  };
}

/**
 * Mock SecureStore with predefined data
 */
export function mockSecureStore(initialData: Record<string, string> = {}) {
  const storage = new Map(Object.entries(initialData));

  return {
    getItemAsync: jest.fn((key: string) => Promise.resolve(storage.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      storage.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      storage.delete(key);
      return Promise.resolve();
    }),
  };
}

/**
 * Create a mock API response
 */
export function createMockResponse<T>(data: T, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(() => Promise.resolve(data)),
    text: jest.fn(() => Promise.resolve(JSON.stringify(data))),
    headers: new Headers(),
  };
}

/**
 * Mock fetch with predefined responses
 */
export function mockFetch(responses: Record<string, { data: unknown; status?: number }>) {
  return jest.fn((url: string) => {
    const response = responses[url];
    if (response) {
      return Promise.resolve(createMockResponse(response.data, response.status));
    }
    return Promise.resolve(createMockResponse({ error: 'Not found' }, 404));
  });
}

/**
 * Wait for loading to finish
 */
export async function waitForLoadingToFinish(
  queryByTestId: (testId: string) => unknown,
): Promise<void> {
  await waitFor(() => {
    expect(queryByTestId('loading-indicator')).toBeNull();
  });
}

/**
 * Simulate a network delay
 */
export function simulateNetworkDelay(ms = 100): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
