/**
 * Frontend Test Utilities
 *
 * Common utilities for React component testing
 */

import { ReactElement } from 'react';
import { render, RenderOptions, RenderResult } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Custom render with providers
 */
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  // Add your provider options here
  initialState?: Record<string, unknown>;
  route?: string;
}

function customRender(
  ui: ReactElement,
  options: CustomRenderOptions = {},
): RenderResult & { user: ReturnType<typeof userEvent.setup> } {
  const { initialState, route = '/', ...renderOptions } = options;

  // Set up user event
  const user = userEvent.setup();

  // Set up window location
  window.history.pushState({}, 'Test page', route);

  // Wrapper with providers
  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    // Add your providers here (QueryClientProvider, ThemeProvider, etc.)
    return <>{children}</>;
  };

  return {
    user,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}

export * from '@testing-library/react';
export { customRender as render, userEvent };

/**
 * Wait for loading to complete
 */
export async function waitForLoadingToFinish() {
  // Customize based on your loading indicators
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Mock next/navigation
 */
export function mockRouter(
  options: {
    pathname?: string;
    query?: Record<string, string>;
    push?: () => void;
    replace?: () => void;
    back?: () => void;
  } = {},
) {
  return {
    pathname: options.pathname || '/',
    query: options.query || {},
    push: options.push || vi.fn(),
    replace: options.replace || vi.fn(),
    back: options.back || vi.fn(),
    prefetch: vi.fn(),
  };
}

/**
 * Create mock API response
 */
export function mockApiResponse<T>(data: T, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  } as Response);
}

/**
 * Mock fetch with responses
 */
export function mockFetch(responses: Map<string, unknown>) {
  global.fetch = vi.fn((url: string) => {
    const response = responses.get(url);
    if (response) {
      return mockApiResponse(response);
    }
    return mockApiResponse({ error: 'Not found' }, 404);
  }) as unknown as typeof fetch;
}

/**
 * Fill form fields
 */
export async function fillForm(
  user: ReturnType<typeof userEvent.setup>,
  fields: Record<string, string>,
) {
  for (const [label, value] of Object.entries(fields)) {
    const input = screen.getByLabelText(new RegExp(label, 'i'));
    await user.clear(input);
    await user.type(input, value);
  }
}

// Re-export vi for mocking
import { vi, screen } from 'vitest';
export { vi };
