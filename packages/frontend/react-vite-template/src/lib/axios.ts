import {
  createAxiosClient,
  setAuthTokens,
  clearAuthTokens,
  isAuthenticated,
} from '@boilerplate/shared-frontend';
import { env } from '../config/env';

const API_BASE_URL = env.VITE_API_URL;

export const api = createAxiosClient({
  baseURL: API_BASE_URL,
  refreshEndpoint: '/auth/refresh',
  onUnauthorized: () => {
    // Redirect to login page
    window.location.href = '/login';
  },
});

export { setAuthTokens, clearAuthTokens, isAuthenticated };
