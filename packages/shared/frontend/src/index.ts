/**
 * Shared Frontend Package
 *
 * @module @boilerplate/shared-frontend
 *
 * Available submodules:
 * - @boilerplate/shared-frontend/forms - Form utilities with Zod validation
 * - @boilerplate/shared-frontend/query - TanStack Query configuration and hooks
 * - @boilerplate/shared-frontend/notifications - Toast notifications with Sonner
 * - @boilerplate/shared-frontend/charts - Recharts components
 * - @boilerplate/shared-frontend/animations - Framer Motion utilities
 * - @boilerplate/shared-frontend/errors - Error boundary and display components
 * - @boilerplate/shared-frontend/dialogs - Dialog utilities (close button, confirmation, open-on-click)
 * - @boilerplate/shared-frontend/components - ThemeScript (FOWT prevention)
 * - @boilerplate/shared-frontend/server - Framework-agnostic SSR helpers
 */

// Contexts
export * from './contexts';

// Hooks
export * from './hooks';

// Utils
export * from './utils';

// Lib (api-client, axios)
export { createApiClient, ApiService, parseApiError, axios } from './lib/api-client';
export type { ApiClientConfig, ApiResponse, ApiError } from './lib/api-client';

// Auth token helpers
export {
  setAuthTokens,
  clearAuthTokens,
  isAuthenticated,
  getAccessToken,
  getRefreshToken,
  createApiClient as createAxiosClient,
} from './lib/axios';

// Error handling
export * from './errors';

// Components (ThemeScript)
export * from './components';

// Dialogs (MUI-based, prop-driven)
export * from './dialogs';

// Note: For tree-shaking, import specific modules directly:
// import { useZodForm } from '@boilerplate/shared-frontend/forms';
// import { toast } from '@boilerplate/shared-frontend/notifications';
// import { LineChart } from '@boilerplate/shared-frontend/charts';
// import { FadeIn } from '@boilerplate/shared-frontend/animations';
// import { ErrorBoundary, ErrorAlert } from '@boilerplate/shared-frontend/errors';
// import { ThemeScript } from '@boilerplate/shared-frontend/components';
// import { ConfirmationDialog } from '@boilerplate/shared-frontend/dialogs';
// import { resolveServerMode } from '@boilerplate/shared-frontend/server';
