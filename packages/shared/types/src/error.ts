/**
 * Error Handling Types
 *
 * Security-first error types for Backend, Frontend, and Mobile
 * CRITICAL: Client should NEVER see internal error details
 *
 * @example Backend usage:
 * const safeError = sanitizeForClient(error, locale, t);
 * res.status(safeError.error.statusCode).json(safeError);
 *
 * @example Frontend usage:
 * <ErrorBoundary fallback={ErrorFallback}>
 *   <App />
 * </ErrorBoundary>
 */

import type { ErrorCode } from './i18n';

// ============================================
// Client-Safe Error Types (Sent to clients)
// ============================================

/**
 * Client-safe error response
 * NEVER contains internal details (stack, paths, DB errors)
 */
export interface SafeApiError {
  success: false;
  error: {
    /** Localized, user-friendly message */
    message: string;
    /** i18n key for client-side translation override */
    messageKey: string;
    /** HTTP status code */
    statusCode: number;
    /** Optional error code (e.g., 'VALIDATION_ERROR', 'AUTH_ERROR') */
    code?: string;
    /** For validation errors - which field failed (optional) */
    field?: string;
    /** Sanitized field errors only (for validation) */
    details?: Record<string, string>;
    /** Request ID for support reference */
    requestId?: string;
  };
}

/**
 * Type guard to check if response is SafeApiError
 */
export function isSafeApiError(response: unknown): response is SafeApiError {
  return (
    typeof response === 'object' &&
    response !== null &&
    'success' in response &&
    response.success === false &&
    'error' in response &&
    typeof (response as SafeApiError).error === 'object' &&
    typeof (response as SafeApiError).error.message === 'string' &&
    typeof (response as SafeApiError).error.statusCode === 'number'
  );
}

// ============================================
// Internal Error Types (Server-side only)
// ============================================

/**
 * Internal error details for logging
 * NEVER sent to client - only for server-side logging
 */
export interface InternalErrorDetails {
  /** Original error message (may contain sensitive info) */
  originalMessage: string;
  /** Stack trace */
  stack?: string | undefined;
  /** Database error details */
  dbError?: {
    code?: string | undefined;
    constraint?: string | undefined;
    table?: string | undefined;
    detail?: string | undefined;
    query?: string | undefined;
  };
  /** File path where error occurred */
  filePath?: string | undefined;
  /** Request ID for correlation */
  requestId?: string | undefined;
  /** User ID if authenticated */
  userId?: string | undefined;
  /** Timestamp */
  timestamp: string;
  /** Environment (development/staging/production) */
  environment: string;
  /** Additional context */
  context?: Record<string, unknown>;
}

// ============================================
// Error Classification
// ============================================

/**
 * Error classification for handling strategy
 *
 * - operational: Expected errors (validation, auth, not found)
 *   → Safe to show to users, no alert needed
 *
 * - programmer: Bugs (type errors, undefined access)
 *   → Log and alert, show generic message
 *
 * - external: Third-party failures (DB down, API timeout)
 *   → Log and alert, show service unavailable
 */
export type ErrorClassification = 'operational' | 'programmer' | 'external';

/**
 * Error severity for logging and alerting
 *
 * - low: Minor issues, no alert
 * - medium: Degraded functionality, log warning
 * - high: Significant issues, alert team
 * - critical: System failure, immediate alert
 */
export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * Classified error with metadata
 */
export interface ClassifiedError {
  /** Error type */
  classification: ErrorClassification;
  /** Severity for logging/alerting */
  severity: ErrorSeverity;
  /** i18n error code for translation */
  errorCode: ErrorCode;
  /** Whether to trigger alerts (Telegram, PagerDuty, etc.) */
  shouldAlert: boolean;
  /** HTTP status code */
  statusCode: number;
}

// ============================================
// Error Configuration
// ============================================

/**
 * Error handling configuration
 */
export interface ErrorConfig {
  /** Include request ID in error responses */
  includeRequestId: boolean;
  /** Max length for error messages */
  maxMessageLength: number;
  /** Max number of field errors to include */
  maxFieldErrors: number;
  /** Environment (affects logging verbosity) */
  environment: 'development' | 'staging' | 'production';
  /** Enable alerting for critical errors */
  alertingEnabled: boolean;
}

/**
 * Default error configuration
 */
export const DEFAULT_ERROR_CONFIG: ErrorConfig = {
  includeRequestId: true,
  maxMessageLength: 500,
  maxFieldErrors: 10,
  environment: 'production',
  alertingEnabled: true,
};

// ============================================
// Sensitive Pattern Types
// ============================================

/**
 * Categories of sensitive patterns to detect
 */
export type SensitivePatternCategory =
  | 'postgres'
  | 'mongo'
  | 'mysql'
  | 'redis'
  | 'paths'
  | 'secrets'
  | 'network'
  | 'stack';

/**
 * Result of sensitive pattern detection
 */
export interface SensitivePatternMatch {
  /** Category of the matched pattern */
  category: SensitivePatternCategory;
  /** The pattern that matched */
  pattern: string;
  /** Whether the match indicates high severity */
  isHighSeverity: boolean;
}

// ============================================
// Error Boundary Types (Frontend/Mobile)
// ============================================

/**
 * Error boundary fallback component props
 */
export interface ErrorFallbackProps {
  /** The error that was caught */
  error: Error;
  /** Function to reset the error boundary */
  resetErrorBoundary: () => void;
  /** Optional additional info */
  errorInfo?: {
    componentStack?: string | undefined;
  };
}

/**
 * Error boundary configuration
 * Note: FallbackComponent is typed as generic to avoid React dependency in types package
 */
export interface ErrorBoundaryConfig<TFallbackComponent = unknown> {
  /** Custom fallback component (React.ComponentType<ErrorFallbackProps>) */
  FallbackComponent?: TFallbackComponent | undefined;
  /** Callback when error is caught */
  onError?:
    | ((error: Error, errorInfo: { componentStack?: string | undefined }) => void)
    | undefined;
  /** Callback when reset is triggered */
  onReset?: (() => void) | undefined;
  /** Whether to log errors to console */
  logToConsole?: boolean | undefined;
  /** Whether to report to crash reporting service */
  reportToCrashService?: boolean | undefined;
}

// ============================================
// Crash Reporter Types (Mobile)
// ============================================

/**
 * Crash reporter configuration
 */
export interface CrashReporterConfig {
  /** Sentry DSN */
  dsn: string;
  /** Environment name */
  environment: string;
  /** Enable crash reporting */
  enabled?: boolean | undefined;
  /** Debug mode */
  debug?: boolean | undefined;
  /** App version */
  release?: string | undefined;
  /** Distribution identifier */
  dist?: string | undefined;
  /** Sample rate for performance monitoring (0.0 - 1.0) */
  tracesSampleRate?: number | undefined;
}

/**
 * User context for crash reporting (sanitized)
 */
export interface CrashReporterUserContext {
  /** User ID (not PII) */
  id: string;
  /** User role */
  role?: string | undefined;
  /** Optional segment/tier */
  segment?: string | undefined;
}

// ============================================
// API Error Display Types
// ============================================

/**
 * Error display variant for UI components
 */
export type ErrorDisplayVariant = 'inline' | 'toast' | 'alert' | 'fullPage' | 'banner';

/**
 * Error display component props
 */
export interface ErrorDisplayProps {
  /** The safe error to display */
  error: SafeApiError;
  /** Display variant */
  variant?: ErrorDisplayVariant | undefined;
  /** Callback when dismiss is clicked */
  onDismiss?: (() => void) | undefined;
  /** Callback when retry is clicked */
  onRetry?: (() => void) | undefined;
  /** Whether to show request ID */
  showRequestId?: boolean | undefined;
  /** Custom title override */
  title?: string | undefined;
  /** Auto-dismiss timeout in ms (0 = no auto-dismiss) */
  autoDismissMs?: number | undefined;
}
