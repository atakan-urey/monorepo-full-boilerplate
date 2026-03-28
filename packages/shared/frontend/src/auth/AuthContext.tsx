'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { ReactNode } from 'react';
import type { User, AuthTokens, AuthContextState, AuthContextActions } from '@boilerplate/types';

import {
  clearAuthTokens,
  setAuthTokens,
  isAuthenticated as checkIsAuthenticated,
  getAccessToken,
} from '../lib/axios';

/**
 * Full auth context type: state + actions + extras
 */
export type AuthContextType = AuthContextState &
  AuthContextActions & {
    /** Login with pre-obtained tokens (e.g. after OAuth callback) */
    loginWithTokens: (tokens: AuthTokens, user: User) => void;
    /** Update current user data partially */
    updateUser: (updates: Partial<User>) => void;
  };

const AuthContext = createContext<AuthContextType | null>(null);

/**
 * AuthProvider configuration props
 */
export interface AuthProviderProps {
  children: ReactNode;
  /** Base URL for auth API calls (e.g. 'http://localhost:3001/api') */
  apiBaseUrl?: string;
  /** Endpoint to fetch current user (default: '/auth/me') */
  meEndpoint?: string;
  /** Called when auth error occurs (e.g. token refresh fails) */
  onAuthError?: (error: unknown) => void;
  /** Custom fetch function for /me endpoint. If not provided, uses fetch with Authorization header */
  fetchMe?: (accessToken: string) => Promise<User | null>;
  /** Custom login function. Must return AuthResponse on success */
  onLogin?: (email: string, password: string) => Promise<{ user: User; tokens: AuthTokens }>;
  /** Custom register function */
  onRegister?: (data: {
    email: string;
    password: string;
    name: string;
  }) => Promise<{ user: User; tokens: AuthTokens }>;
  /** Custom logout function (called after clearing tokens) */
  onLogout?: () => Promise<void>;
  /** Custom forgot password function */
  onForgotPassword?: (email: string) => Promise<void>;
  /** Custom reset password function */
  onResetPassword?: (token: string, password: string) => Promise<void>;
}

/**
 * Shared AuthProvider that consolidates duplicate auth logic across templates.
 *
 * Features:
 * - Token management via localStorage (accessToken + refreshToken)
 * - Auto-fetch user on mount if token exists
 * - Fully customizable via callback props (no hardcoded API calls)
 * - Works with any router (Next.js, react-router, etc.)
 */
export function AuthProvider({
  children,
  apiBaseUrl,
  meEndpoint = '/auth/me',
  onAuthError,
  fetchMe,
  onLogin,
  onRegister,
  onLogout,
  onForgotPassword,
  onResetPassword,
}: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch current user on mount if authenticated
  useEffect(() => {
    const checkAuth = async () => {
      if (!checkIsAuthenticated()) {
        setIsLoading(false);
        return;
      }

      const token = getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        let userData: User | null = null;

        if (fetchMe) {
          userData = await fetchMe(token);
        } else if (apiBaseUrl) {
          const response = await fetch(`${apiBaseUrl}${meEndpoint}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (response.ok) {
            const data = await response.json();
            userData = data.data ?? data.user ?? data;
          }
        }

        if (userData) {
          setUser(userData);
        } else {
          // Token exists but user fetch failed — clear
          clearAuthTokens();
        }
      } catch (err) {
        onAuthError?.(err);
        clearAuthTokens();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setError(null);
      setIsLoading(true);
      try {
        if (onLogin) {
          const result = await onLogin(email, password);
          setAuthTokens(result.tokens.accessToken, result.tokens.refreshToken);
          setUser(result.user);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Login failed';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [onLogin],
  );

  const register = useCallback(
    async (data: { email: string; password: string; name: string }) => {
      setError(null);
      setIsLoading(true);
      try {
        if (onRegister) {
          const result = await onRegister(data);
          setAuthTokens(result.tokens.accessToken, result.tokens.refreshToken);
          setUser(result.user);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [onRegister],
  );

  const logout = useCallback(async () => {
    clearAuthTokens();
    setUser(null);
    setError(null);
    await onLogout?.();
  }, [onLogout]);

  const refreshToken = useCallback(async () => {
    // Token refresh is handled by the axios interceptor in lib/axios.ts
    // This is a manual trigger if needed
  }, []);

  const forgotPassword = useCallback(
    async (email: string) => {
      setError(null);
      try {
        await onForgotPassword?.(email);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to send reset email';
        setError(message);
        throw err;
      }
    },
    [onForgotPassword],
  );

  const resetPassword = useCallback(
    async (token: string, password: string) => {
      setError(null);
      try {
        await onResetPassword?.(token, password);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to reset password';
        setError(message);
        throw err;
      }
    },
    [onResetPassword],
  );

  const loginWithTokens = useCallback((tokens: AuthTokens, userData: User) => {
    setAuthTokens(tokens.accessToken, tokens.refreshToken);
    setUser(userData);
    setError(null);
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : null));
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      error,
      login,
      register,
      logout,
      refreshToken,
      forgotPassword,
      resetPassword,
      loginWithTokens,
      updateUser,
    }),
    [
      user,
      isLoading,
      error,
      login,
      register,
      logout,
      refreshToken,
      forgotPassword,
      resetPassword,
      loginWithTokens,
      updateUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access auth context. Must be used within AuthProvider.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
