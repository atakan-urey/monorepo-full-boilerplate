/**
 * Mobile Error Sanitizer
 *
 * Client-side sanitization for defense in depth.
 * Backend should already sanitize, but we double-check.
 *
 * @example
 * const safeError = sanitizeClientError(apiError);
 * showAlert(getDisplayMessage(safeError));
 */

import type { SafeApiError } from '@boilerplate/types';

// ============================================
// Sensitive Patterns (Client-side check)
// ============================================

/**
 * Patterns that should NEVER appear in client-visible errors
 * These indicate a backend sanitization failure
 */
const SENSITIVE_PATTERNS = [
  // File paths
  /\/Users\/[^/]+\//i,
  /\/home\/[^/]+\//i,
  /\/var\//i,
  /[A-Z]:\\/i,
  /at\s+[^\s]+\s+\([^)]+\)/,

  // Stack traces
  /Error:.*\n\s+at\s/,
  /\.ts:\d+:\d+/,
  /\.js:\d+:\d+/,

  // Database errors
  /duplicate key/i,
  /unique constraint/i,
  /foreign key/i,
  /relation "[\w]+" does not exist/i,
  /E11000 duplicate key/i,
  /ECONNREFUSED/i,

  // Internal details
  /internal server error/i,
  /undefined is not/i,
  /cannot read property/i,
  /null is not/i,
];

// ============================================
// Generic Fallback Messages
// ============================================

const GENERIC_MESSAGES: Record<string, Record<string, string>> = {
  serverError: {
    tr: 'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
    en: 'An unexpected error occurred. Please try again later.',
  },
  networkError: {
    tr: 'Bağlantı hatası oluştu. İnternet bağlantınızı kontrol edin.',
    en: 'Connection error. Please check your internet connection.',
  },
  unknownError: {
    tr: 'Bir hata oluştu.',
    en: 'An error occurred.',
  },
};

// ============================================
// Sanitization Functions
// ============================================

/**
 * Check if a message contains sensitive information
 */
export function containsSensitiveInfo(message: string): boolean {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Sanitize a message by removing sensitive information
 */
export function sanitizeMessage(message: string, locale: string = 'tr'): string {
  if (!message) {
    const fallback = GENERIC_MESSAGES['unknownError'];
    return (fallback && fallback[locale]) || message || '';
  }

  // Check for sensitive patterns
  if (containsSensitiveInfo(message)) {
    const fallback = GENERIC_MESSAGES['serverError'];
    return (fallback && fallback[locale]) || 'An error occurred.';
  }

  // Truncate very long messages
  if (message.length > 500) {
    return message.substring(0, 497) + '...';
  }

  return message;
}

/**
 * Create a safe error structure from unknown error
 */
export function sanitizeClientError(error: unknown, locale: string = 'tr'): SafeApiError {
  // Already a SafeApiError
  if (isSafeApiError(error)) {
    // Double-check the message is clean
    return {
      success: false,
      error: {
        ...error.error,
        message: sanitizeMessage(error.error.message, locale),
      },
    };
  }

  // Axios error response
  if (isAxiosErrorResponse(error)) {
    const axiosError = error as { response?: { data?: unknown; status?: number } };
    if (axiosError.response?.data && isSafeApiError(axiosError.response.data)) {
      return sanitizeClientError(axiosError.response.data, locale);
    }

    // Network error
    if (!axiosError.response) {
      const fallback = GENERIC_MESSAGES['networkError'];
      return {
        success: false,
        error: {
          message: (fallback && fallback[locale]) || 'Network error',
          messageKey: 'errors.networkError',
          statusCode: 0,
        },
      };
    }
  }

  // Standard Error object
  if (error instanceof Error) {
    return {
      success: false,
      error: {
        message: sanitizeMessage(error.message, locale),
        messageKey: 'errors.unknownError',
        statusCode: 500,
      },
    };
  }

  // Unknown error type
  const fallback = GENERIC_MESSAGES['unknownError'];
  return {
    success: false,
    error: {
      message: (fallback && fallback[locale]) || 'An error occurred.',
      messageKey: 'errors.unknownError',
      statusCode: 500,
    },
  };
}

// ============================================
// Type Guards
// ============================================

/**
 * Check if error is SafeApiError format
 */
export function isSafeApiError(error: unknown): error is SafeApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'success' in error &&
    error.success === false &&
    'error' in error &&
    typeof (error as SafeApiError).error === 'object' &&
    typeof (error as SafeApiError).error.message === 'string' &&
    typeof (error as SafeApiError).error.statusCode === 'number'
  );
}

/**
 * Check if error is an Axios error response
 */
function isAxiosErrorResponse(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    ('response' in error || 'request' in error || 'isAxiosError' in error)
  );
}

/**
 * Check if error is of a specific type based on messageKey or statusCode
 */
export function isErrorType(
  error: SafeApiError,
  type: 'auth' | 'validation' | 'notFound' | 'rateLimit' | 'server' | 'network',
): boolean {
  const { statusCode, messageKey } = error.error;

  switch (type) {
    case 'auth':
      return statusCode === 401 || messageKey.includes('auth');
    case 'validation':
      return statusCode === 400 || messageKey.includes('validation');
    case 'notFound':
      return statusCode === 404 || messageKey.includes('notFound');
    case 'rateLimit':
      return statusCode === 429 || messageKey.includes('rateLimit');
    case 'server':
      return statusCode >= 500 || messageKey.includes('server');
    case 'network':
      return statusCode === 0 || messageKey.includes('network');
    default:
      return false;
  }
}

// ============================================
// Display Helpers
// ============================================

/**
 * Get user-friendly display message from error
 */
export function getDisplayMessage(error: SafeApiError): string {
  return error.error.message;
}

/**
 * Get error code if available
 */
export function getErrorCode(error: SafeApiError): string | undefined {
  return error.error.code;
}

/**
 * Get request ID for support reference
 */
export function getRequestId(error: SafeApiError): string | undefined {
  return error.error.requestId;
}
