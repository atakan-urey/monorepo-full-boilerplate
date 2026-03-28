/**
 * Login Page Tests
 *
 * Tests the Login form rendering, validation, and API integration.
 * Uses Vitest + Testing Library with mocked axios.
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LoginPage } from '@/pages/Login';

// Mock the axios module
const mockPost = vi.fn();
const mockSetAuthTokens = vi.fn();

vi.mock('@/lib/axios', () => ({
  api: { post: (...args: unknown[]) => mockPost(...args) },
  setAuthTokens: (...args: unknown[]) => mockSetAuthTokens(...args),
}));

// Mock react-router-dom navigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    mockPost.mockReset();
    mockSetAuthTokens.mockReset();
    mockNavigate.mockReset();
  });

  // ===========================================
  // Rendering
  // ===========================================

  it('should render the login form', () => {
    renderLogin();

    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to home/i })).toBeInTheDocument();
  });

  // ===========================================
  // Validation
  // ===========================================

  it('should show validation errors for empty submission', async () => {
    renderLogin();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      // Zod loginSchema requires email and password
      expect(screen.getByText(/invalid/i)).toBeInTheDocument();
    });
  });

  it('should show error for invalid email format', async () => {
    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'bad-email');
    await user.type(screen.getByLabelText(/password/i), 'SomePassword123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid/i)).toBeInTheDocument();
    });
  });

  // ===========================================
  // Successful Login
  // ===========================================

  it('should call API and navigate on successful login', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        data: {
          accessToken: 'access-token-123',
          refreshToken: 'refresh-token-456',
        },
      },
    });

    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'SecurePass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/auth/login', {
        email: 'test@example.com',
        password: 'SecurePass123!',
      });
    });

    await waitFor(() => {
      expect(mockSetAuthTokens).toHaveBeenCalledWith('access-token-123', 'refresh-token-456');
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  // ===========================================
  // Failed Login
  // ===========================================

  it('should show error message on API failure', async () => {
    mockPost.mockRejectedValueOnce({
      response: {
        data: {
          message: 'Invalid email or password',
        },
      },
    });

    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid email or password')).toBeInTheDocument();
    });
  });

  it('should show default error message when API returns no message', async () => {
    mockPost.mockRejectedValueOnce({
      response: {},
    });

    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid email or password')).toBeInTheDocument();
    });
  });
});
