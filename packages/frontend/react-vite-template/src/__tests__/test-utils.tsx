/**
 * Test utilities for React Vite Template
 */
import { type ReactElement } from 'react';
import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string;
}

function customRender(
  ui: ReactElement,
  options: CustomRenderOptions = {},
): RenderResult & { user: ReturnType<typeof userEvent.setup> } {
  const { route = '/', ...renderOptions } = options;

  const user = userEvent.setup();

  window.history.pushState({}, 'Test page', route);

  const Wrapper = ({ children }: { children: React.ReactNode }) => {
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
 * Mock API response factory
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
 * Mock react-router-dom navigation
 */
export function createMockNavigate() {
  return vi.fn();
}
