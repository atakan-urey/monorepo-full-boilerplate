/**
 * Error Handling Module for Frontend
 *
 * Provides components and utilities for handling and displaying errors.
 *
 * @example
 * // Error Boundary
 * import { ErrorBoundary, DefaultErrorFallback } from '@boilerplate/shared-frontend/errors';
 *
 * <ErrorBoundary fallback={DefaultErrorFallback}>
 *   <App />
 * </ErrorBoundary>
 *
 * @example
 * // Error Display
 * import { ErrorAlert, sanitizeClientError } from '@boilerplate/shared-frontend/errors';
 *
 * const safeError = sanitizeClientError(apiError);
 * <ErrorAlert error={safeError} onRetry={handleRetry} />
 */

// Error Boundary
export {
  ErrorBoundary,
  DefaultErrorFallback,
  useErrorHandler,
  withErrorBoundary,
  ErrorReportProvider,
  useErrorReport,
} from './error-boundary';

// Error Display Components
export {
  ErrorAlert,
  ErrorToast,
  FullPageError,
  ErrorBanner,
  ErrorDisplay,
  type ErrorAlertProps,
  type ErrorToastProps,
  type FullPageErrorProps,
  type ErrorBannerProps,
} from './error-display';

// Error Sanitization
export {
  sanitizeClientError,
  sanitizeMessage,
  containsSensitiveInfo,
  isSafeApiError,
  isApiErrorResponse,
  getDisplayMessage,
  getErrorCode,
  isErrorType,
} from './error-sanitizer';
