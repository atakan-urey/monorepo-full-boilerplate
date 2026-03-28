import {
  createAxiosClient,
  setAuthTokens,
  clearAuthTokens,
  isAuthenticated,
} from '@boilerplate/shared-frontend';
import { env } from '../config/env';

const API_BASE_URL = env.NEXT_PUBLIC_API_URL;

export const api = createAxiosClient({
  baseURL: API_BASE_URL,
  refreshEndpoint: '/auth/refresh',
  onUnauthorized: () => {
    // Redirect to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  },
});

export { setAuthTokens, clearAuthTokens, isAuthenticated };
