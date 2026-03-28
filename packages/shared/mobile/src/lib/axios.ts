import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { secureStorage } from '../storage/secure-storage';
import { STORAGE_KEYS } from '../storage/storage-keys';
import { sanitizeClientError } from '../errors/error-sanitizer';

export interface ApiConfig {
  baseURL: string;
  timeout?: number;
  /** Endpoint for token refresh. Default: '/auth/refresh' */
  refreshEndpoint?: string;
  /** Max retry count for 5xx/network errors. Default: 2 */
  maxRetries?: number;
  /** Custom access token getter. Default: reads from secureStorage */
  getAccessToken?: () => Promise<string | null>;
  /** Custom refresh token getter. Default: reads from secureStorage */
  getRefreshToken?: () => Promise<string | null>;
  /** Called after tokens are refreshed. Default: stores both tokens via secureStorage */
  onTokenRefreshed?: (accessToken: string, refreshToken: string) => Promise<void>;
  /** Called when auth fails permanently (refresh failed). Default: no-op */
  onAuthFailure?: () => void;
  /** Transform AxiosErrors to SafeApiError via sanitizeClientError. Default: false */
  transformErrors?: boolean;
}

// ============================================
// Token Refresh Queue
// ============================================

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null): void {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

// ============================================
// Default Token Handlers
// ============================================

async function defaultGetAccessToken(): Promise<string | null> {
  return secureStorage.get<string>(STORAGE_KEYS.ACCESS_TOKEN);
}

async function defaultGetRefreshToken(): Promise<string | null> {
  return secureStorage.get<string>(STORAGE_KEYS.REFRESH_TOKEN);
}

async function defaultOnTokenRefreshed(accessToken: string, refreshToken: string): Promise<void> {
  await secureStorage.set(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  await secureStorage.set(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
}

// ============================================
// Retry Helpers
// ============================================

function isRetryableError(error: AxiosError): boolean {
  // No response = network error or timeout → retryable
  if (!error.response) return true;

  // 5xx server errors → retryable
  if (error.response.status >= 500) return true;

  // 4xx client errors → not retryable
  return false;
}

function getRetryDelay(retryCount: number): number {
  return 1000 * Math.pow(2, retryCount);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================
// API Client Factory
// ============================================

/**
 * Creates an Axios instance with auth interceptors, token refresh queue,
 * retry with exponential backoff, and optional error transformation.
 */
export const createApiClient = (config: ApiConfig): AxiosInstance => {
  const {
    baseURL,
    timeout = 30000,
    refreshEndpoint = '/auth/refresh',
    maxRetries = 2,
    getAccessToken = defaultGetAccessToken,
    getRefreshToken = defaultGetRefreshToken,
    onTokenRefreshed = defaultOnTokenRefreshed,
    onAuthFailure,
    transformErrors = false,
  } = config;

  const client = axios.create({
    baseURL,
    timeout,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor - add auth token
  client.interceptors.request.use(
    async (reqConfig: InternalAxiosRequestConfig) => {
      try {
        const token = await getAccessToken();
        if (token && reqConfig.headers) {
          reqConfig.headers['Authorization'] = `Bearer ${token}`;
        }
      } catch {
        // Token not available
      }
      return reqConfig;
    },
    (error) => Promise.reject(error),
  );

  // Response interceptor - token refresh, retry, error transform
  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & {
        _retry?: boolean;
        _retryCount?: number;
      };

      if (!originalRequest) {
        return Promise.reject(transformErrors ? sanitizeClientError(error) : error);
      }

      // --- 401 Token Refresh Logic ---
      if (error.response?.status === 401 && !originalRequest._retry) {
        // If already refreshing, queue this request
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers['Authorization'] = `Bearer ${token}`;
              return client(originalRequest);
            })
            .catch((err) => {
              return Promise.reject(transformErrors ? sanitizeClientError(err) : err);
            });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const refreshToken = await getRefreshToken();

          if (!refreshToken) {
            throw new Error('No refresh token available');
          }

          const response = await axios.post(`${baseURL}${refreshEndpoint}`, {
            refreshToken,
          });

          const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;

          await onTokenRefreshed(newAccessToken, newRefreshToken);

          processQueue(null, newAccessToken);

          originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
          return client(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);

          // Clear stored tokens on auth failure
          try {
            await secureStorage.remove(STORAGE_KEYS.ACCESS_TOKEN);
            await secureStorage.remove(STORAGE_KEYS.REFRESH_TOKEN);
          } catch {
            // Ignore storage cleanup errors
          }

          if (onAuthFailure) {
            onAuthFailure();
          }

          return Promise.reject(transformErrors ? sanitizeClientError(refreshError) : refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      // --- Retry with Exponential Backoff ---
      const retryCount = originalRequest._retryCount ?? 0;

      if (isRetryableError(error) && retryCount < maxRetries) {
        originalRequest._retryCount = retryCount + 1;
        const delay = getRetryDelay(retryCount);
        await sleep(delay);
        return client(originalRequest);
      }

      // --- Error Transformation ---
      if (transformErrors) {
        return Promise.reject(sanitizeClientError(error));
      }

      return Promise.reject(error);
    },
  );

  return client;
};

// ============================================
// Default API Client Singleton
// ============================================

let defaultClient: AxiosInstance | null = null;

export const initApiClient = (config: ApiConfig): AxiosInstance => {
  defaultClient = createApiClient(config);
  return defaultClient;
};

export const getApiClient = (): AxiosInstance => {
  if (!defaultClient) {
    throw new Error('API client not initialized. Call initApiClient() first.');
  }
  return defaultClient;
};

export { axios };
