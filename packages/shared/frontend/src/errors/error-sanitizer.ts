/**
 * Client-side Error Sanitizer
 *
 * Additional defense layer for sanitizing errors on the client.
 * Backend should already sanitize, but this provides defense-in-depth.
 *
 * @example
 * const safeError = sanitizeClientError(apiError);
 * showErrorToast(safeError);
 */

import type { SafeApiError, SupportedLocale } from '@boilerplate/types';

// ============================================
// Sensitive Patterns (Subset for client-side)
// ============================================

/**
 * Patterns that indicate sensitive information leaked
 */
const SENSITIVE_PATTERNS = [
  // Stack traces
  /^\s*at\s+.+$/gm,
  /Error:\s*\n\s+at/g,

  // File paths
  /\/Users\/[^\s'"]+/g,
  /\/home\/[^\s'"]+/g,
  /[A-Z]:\\[^\s'"]+/gi,
  /node_modules\/[^\s'"]+/g,

  // Database errors
  /duplicate key value violates/i,
  /violates foreign key constraint/i,
  /relation ".*" does not exist/i,
  /E11000 duplicate key error/i,
  /Cast to ObjectId failed/i,

  // Connection info
  /mongodb(\+srv)?:\/\/[^\s]+/gi,
  /postgres(ql)?:\/\/[^\s]+/gi,
  /localhost(:\d+)?/gi,
];

/**
 * Default fallback messages by locale
 */
const FALLBACK_MESSAGES: Record<SupportedLocale, string> = {
  tr: 'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
  en: 'An error occurred. Please try again later.',
};

// ============================================
// Sanitization Functions
// ============================================

/**
 * Check if a message contains sensitive information
 */
export function containsSensitiveInfo(message: string): boolean {
  if (!message || typeof message !== 'string') {
    return false;
  }

  return SENSITIVE_PATTERNS.some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(message);
  });
}

/**
 * Sanitize an error message (remove sensitive patterns)
 */
export function sanitizeMessage(message: string, locale: SupportedLocale = 'tr'): string {
  if (!message || typeof message !== 'string') {
    return FALLBACK_MESSAGES[locale];
  }

  // If contains sensitive info, return generic message
  if (containsSensitiveInfo(message)) {
    return FALLBACK_MESSAGES[locale];
  }

  // Truncate if too long (defense against long error dumps)
  if (message.length > 500) {
    return message.substring(0, 497) + '...';
  }

  return message;
}

/**
 * Sanitize an error response from the API
 * Ensures no sensitive information is displayed to users
 */
export function sanitizeClientError(error: unknown, locale: SupportedLocale = 'tr'): SafeApiError {
  // Already SafeApiError format
  if (isSafeApiError(error)) {
    return {
      ...error,
      error: {
        ...error.error,
        message: sanitizeMessage(error.error.message, locale),
      },
    };
  }

  // Axios/fetch error with response data
  if (isApiErrorResponse(error)) {
    const axiosError = error as { response?: { data?: unknown } };
    const errorData = axiosError.response?.data || error;
    return sanitizeClientError(errorData, locale);
  }

  // Plain Error object
  if (error instanceof Error) {
    return {
      success: false,
      error: {
        message: sanitizeMessage(error.message, locale),
        messageKey: 'serverError',
        statusCode: 500,
      },
    };
  }

  // Unknown error type
  return {
    success: false,
    error: {
      message: FALLBACK_MESSAGES[locale],
      messageKey: 'serverError',
      statusCode: 500,
    },
  };
}

// ============================================
// Type Guards
// ============================================

/**
 * Check if response is SafeApiError format
 */
export function isSafeApiError(response: unknown): response is SafeApiError {
  if (typeof response !== 'object' || response === null) {
    return false;
  }
  const obj = response as Record<string, unknown>;
  if (obj['success'] !== false || !('error' in obj)) {
    return false;
  }
  const errorObj = obj['error'];
  if (typeof errorObj !== 'object' || errorObj === null) {
    return false;
  }
  const err = errorObj as Record<string, unknown>;
  return typeof err['message'] === 'string' && typeof err['statusCode'] === 'number';
}

/**
 * Check if error is an API error response (Axios, fetch, etc.)
 */
export function isApiErrorResponse(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const obj = error as Record<string, unknown>;
  if (!('response' in obj)) {
    return false;
  }
  const response = obj['response'];
  return typeof response === 'object' && response !== null && 'data' in response;
}

// ============================================
// Display Helpers
// ============================================

/**
 * Get display message from error, with optional translation override
 */
export function getDisplayMessage(error: SafeApiError, t?: (key: string) => string): string {
  // Try client-side translation first
  if (t && error.error.messageKey) {
    try {
      const translated = t(`errors.${error.error.messageKey}`);
      // Check if translation exists (not the same as the key)
      if (translated && translated !== `errors.${error.error.messageKey}`) {
        return translated;
      }
    } catch {
      // Translation failed, use server message
    }
  }

  // Fall back to server-provided message
  return error.error.message;
}

/**
 * Extract error code for analytics/debugging
 */
export function getErrorCode(error: SafeApiError): string {
  return error.error.code || error.error.messageKey || 'UNKNOWN_ERROR';
}

/**
 * Check if error is a specific type
 */
export function isErrorType(
  error: SafeApiError,
  type: 'auth' | 'validation' | 'notFound' | 'rateLimit' | 'server',
): boolean {
  const code = error.error.code || '';
  const statusCode = error.error.statusCode;

  switch (type) {
    case 'auth':
      return code === 'AUTH_ERROR' || statusCode === 401 || statusCode === 403;
    case 'validation':
      return code === 'VALIDATION_ERROR' || statusCode === 400 || statusCode === 422;
    case 'notFound':
      return code === 'NOT_FOUND' || statusCode === 404;
    case 'rateLimit':
      return code === 'RATE_LIMIT' || statusCode === 429;
    case 'server':
      return code === 'SERVER_ERROR' || statusCode >= 500;
    default:
      return false;
  }
}
