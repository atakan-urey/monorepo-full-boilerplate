/**
 * Mobile Error Handling Module
 *
 * Security-first error handling for React Native applications.
 *
 * @example
 * // Error Boundary
 * import { ErrorBoundary, DefaultErrorFallback } from '@boilerplate/shared-mobile/errors';
 *
 * <ErrorBoundary FallbackComponent={DefaultErrorFallback}>
 *   <App />
 * </ErrorBoundary>
 *
 * @example
 * // Error Display
 * import { ErrorScreen, ErrorAlert, sanitizeClientError } from '@boilerplate/shared-mobile/errors';
 *
 * const safeError = sanitizeClientError(apiError);
 * <ErrorAlert error={safeError} onRetry={handleRetry} />
 *
 * @example
 * // Crash Reporting (requires @sentry/react-native)
 * import { initCrashReporter, reportError, setUserContext } from '@boilerplate/shared-mobile/errors';
 *
 * initCrashReporter({ dsn: SENTRY_DSN, environment: 'production' });
 * setUserContext({ id: user.id });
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
  ErrorScreen,
  ErrorAlert,
  ErrorBanner,
  type ErrorScreenProps,
  type ErrorAlertProps,
  type ErrorBannerProps,
} from './error-screen';

// Error Sanitization
export {
  sanitizeClientError,
  sanitizeMessage,
  containsSensitiveInfo,
  isSafeApiError,
  isErrorType,
  getDisplayMessage,
  getErrorCode,
  getRequestId,
} from './error-sanitizer';

// Crash Reporting
export {
  initCrashReporter,
  reportError,
  reportMessage,
  setUserContext,
  clearUserContext,
  setContext,
  setTag,
  addBreadcrumb,
  isCrashReporterInitialized,
} from './crash-reporter';
