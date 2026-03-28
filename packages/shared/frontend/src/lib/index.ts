// Named exports from api-client
export {
  createApiClient,
  parseApiError,
  type ApiClientConfig,
  type ApiResponse,
  type ApiError,
} from './api-client';

// Named exports from axios (with token refresh)
export {
  createApiClient as createApiClientWithRefresh,
  setAuthTokens,
  getAccessToken,
  clearAuthTokens,
  isAuthenticated,
} from './axios';

// Re-export axios types
export { axios, AxiosError } from './api-client';
export type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
