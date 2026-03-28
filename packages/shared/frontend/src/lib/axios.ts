import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

import { storage } from '../utils/storage';

const TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

interface ApiClientConfig {
  baseURL: string;
  refreshEndpoint?: string;
  onUnauthorized?: () => void;
}

/**
 * Create an axios instance with token refresh capability
 */
export function createApiClient(config: ApiClientConfig): AxiosInstance {
  const { baseURL, refreshEndpoint = '/auth/refresh', onUnauthorized } = config;

  const instance = axios.create({
    baseURL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  let isRefreshing = false;
  let failedQueue: Array<{
    resolve: (value: unknown) => void;
    reject: (error: unknown) => void;
  }> = [];

  const processQueue = (error: Error | null, token: string | null = null) => {
    failedQueue.forEach((prom) => {
      if (error) {
        prom.reject(error);
      } else {
        prom.resolve(token);
      }
    });
    failedQueue = [];
  };

  // Request interceptor - add auth token
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = storage.get<string | null>(TOKEN_KEY, null);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  // Response interceptor - handle token refresh
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

      if (error.response?.status === 401 && !originalRequest._retry) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
              }
              return instance(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        const refreshToken = storage.get<string | null>(REFRESH_TOKEN_KEY, null);

        if (!refreshToken) {
          isRefreshing = false;
          onUnauthorized?.();
          return Promise.reject(error);
        }

        try {
          const response = await axios.post<RefreshResponse>(`${baseURL}${refreshEndpoint}`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data;

          storage.set(TOKEN_KEY, accessToken);
          storage.set(REFRESH_TOKEN_KEY, newRefreshToken);

          instance.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

          processQueue(null, accessToken);

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }

          return instance(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError as Error, null);
          storage.remove(TOKEN_KEY);
          storage.remove(REFRESH_TOKEN_KEY);
          onUnauthorized?.();
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    },
  );

  return instance;
}

/**
 * Set auth tokens in storage
 */
export function setAuthTokens(accessToken: string, refreshToken: string): void {
  storage.set(TOKEN_KEY, accessToken);
  storage.set(REFRESH_TOKEN_KEY, refreshToken);
}

/**
 * Clear auth tokens from storage
 */
export function clearAuthTokens(): void {
  storage.remove(TOKEN_KEY);
  storage.remove(REFRESH_TOKEN_KEY);
}

/**
 * Get access token from storage
 */
export function getAccessToken(): string | null {
  return storage.get<string | null>(TOKEN_KEY, null);
}

/**
 * Get refresh token from storage
 */
export function getRefreshToken(): string | null {
  return storage.get<string | null>(REFRESH_TOKEN_KEY, null);
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return !!getAccessToken();
}

// Re-export axios types
export type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
