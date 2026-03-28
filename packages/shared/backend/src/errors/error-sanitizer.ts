/**
 * Error Sanitizer Module
 *
 * Removes sensitive information from errors before sending to clients.
 * CRITICAL: All errors MUST pass through this before reaching clients.
 *
 * @example
 * const safeError = sanitizeForClient(error, 'tr', req.t);
 * res.status(safeError.error.statusCode).json(safeError);
 */

import { StatusCodes } from 'http-status-codes';
import type {
  SafeApiError,
  InternalErrorDetails,
  ErrorCode,
  SupportedLocale,
} from '@boilerplate/types';
import { ApiError } from './index';
import { classifyError } from './error-classifier';
import { containsSensitiveInfo, removeSensitivePatterns } from './sensitive-patterns';

// ============================================
// Types
// ============================================

/**
 * Sanitization options
 */
export interface SanitizeOptions {
  /** Allow field-level errors (for validation) */
  allowFieldErrors?: boolean;
  /** Maximum number of field errors to include */
  maxFieldErrors?: number;
  /** Include request ID in response */
  includeRequestId?: boolean;
  /** Request ID value */
  requestId?: string;
  /** Maximum message length */
  maxMessageLength?: number;
}

/**
 * Translation function type
 */
export type TranslationFunction = (key: string, options?: Record<string, unknown>) => string;

// ============================================
// Default Messages (Fallbacks)
// ============================================

/**
 * Generic safe messages by error type
 */
const GENERIC_MESSAGES: Record<string, Record<SupportedLocale, string>> = {
  serverError: {
    tr: 'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
    en: 'An error occurred. Please try again later.',
  },
  validationError: {
    tr: 'Gönderilen veriler geçersiz.',
    en: 'The submitted data is invalid.',
  },
  unauthorized: {
    tr: 'Bu işlem için giriş yapmanız gerekiyor.',
    en: 'You need to sign in to perform this action.',
  },
  forbidden: {
    tr: 'Bu işlemi yapmaya yetkiniz yok.',
    en: 'You do not have permission to perform this action.',
  },
  notFound: {
    tr: 'İstenen kaynak bulunamadı.',
    en: 'The requested resource was not found.',
  },
  conflict: {
    tr: 'Bu işlem mevcut kaynaklarla çakışıyor.',
    en: 'This action conflicts with existing resources.',
  },
  rateLimited: {
    tr: 'Çok fazla istek gönderdiniz. Lütfen bekleyin.',
    en: 'Too many requests. Please wait.',
  },
  serviceUnavailable: {
    tr: 'Servis şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.',
    en: 'Service is temporarily unavailable. Please try again later.',
  },
};

/**
 * Get generic message for error type
 */
function getGenericMessage(type: string, locale: SupportedLocale): string {
  const messages = GENERIC_MESSAGES[type];
  if (messages) {
    return messages[locale];
  }
  // Fallback to serverError
  const fallback = GENERIC_MESSAGES['serverError'];
  return fallback ? fallback[locale] : 'An error occurred';
}

// ============================================
// Message Sanitization
// ============================================

/**
 * Sanitize an error message for client display
 *
 * If the message contains sensitive information, returns a generic message.
 * Otherwise, applies length limits and removes any remaining sensitive patterns.
 */
export function sanitizeErrorMessage(
  message: string,
  locale: SupportedLocale = 'en',
  maxLength: number = 500,
): string {
  // Empty or non-string message
  if (!message || typeof message !== 'string') {
    return getGenericMessage('serverError', locale);
  }

  // Check for sensitive information
  if (containsSensitiveInfo(message)) {
    return getGenericMessage('serverError', locale);
  }

  // Remove any remaining sensitive patterns (defense in depth)
  let sanitized = removeSensitivePatterns(message);

  // Truncate if too long
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength - 3) + '...';
  }

  return sanitized;
}

/**
 * Sanitize field errors (for validation responses)
 */
export function sanitizeFieldErrors(
  details: Record<string, unknown> | undefined,
  maxFields: number = 10,
): Record<string, string> | undefined {
  if (!details || typeof details !== 'object') {
    return undefined;
  }

  const sanitized: Record<string, string> = {};
  let count = 0;

  for (const [key, value] of Object.entries(details)) {
    if (count >= maxFields) break;

    // Only include simple field names (no paths or complex keys)
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) continue;

    // Only include string values
    if (typeof value === 'string') {
      // Check for sensitive info in the value
      if (!containsSensitiveInfo(value)) {
        sanitized[key] = value.substring(0, 200);
        count++;
      }
    }
  }

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

// ============================================
// Internal Details Extraction
// ============================================

/**
 * Extract internal error details for logging
 * This information is NEVER sent to clients
 */
export function extractInternalDetails(
  error: Error | unknown,
  context?: {
    requestId?: string;
    userId?: string;
    environment?: string;
  },
): InternalErrorDetails {
  const timestamp = new Date().toISOString();
  const environment = context?.environment || process.env['NODE_ENV'] || 'production';

  // Handle non-Error objects
  if (!(error instanceof Error)) {
    return {
      originalMessage: String(error),
      timestamp,
      environment,
      requestId: context?.requestId,
      userId: context?.userId,
    };
  }

  const details: InternalErrorDetails = {
    originalMessage: error.message,
    stack: error.stack,
    timestamp,
    environment,
    requestId: context?.requestId,
    userId: context?.userId,
  };

  // Extract database error details if present
  const anyError = error as any;

  // PostgreSQL error details
  if (anyError.code && typeof anyError.code === 'string') {
    details.dbError = {
      code: anyError.code,
      constraint: anyError.constraint,
      table: anyError.table,
      detail: anyError.detail,
    };
  }

  // Mongoose/MongoDB error details
  if (anyError.code && typeof anyError.code === 'number') {
    details.dbError = {
      code: String(anyError.code),
      detail: anyError.errmsg || anyError.message,
    };
  }

  // Extract file path from stack if available
  if (error.stack) {
    const pathMatch = error.stack.match(/at\s+[^\s]+\s+\(([^)]+)\)/);
    if (pathMatch) {
      details.filePath = pathMatch[1];
    }
  }

  return details;
}

// ============================================
// Main Sanitization Function
// ============================================

/**
 * Sanitize an error for client response
 *
 * This is the primary function to use before sending errors to clients.
 * It ensures no sensitive information leaks.
 *
 * @param error - The error to sanitize
 * @param locale - Target locale for messages
 * @param t - Translation function (optional)
 * @param options - Sanitization options
 *
 * @example
 * app.use((err, req, res, next) => {
 *   const safeError = sanitizeForClient(err, req.locale, req.t);
 *   res.status(safeError.error.statusCode).json(safeError);
 * });
 */
export function sanitizeForClient(
  error: Error | ApiError | unknown,
  locale: SupportedLocale = 'en',
  t?: TranslationFunction,
  options: SanitizeOptions = {},
): SafeApiError {
  const {
    allowFieldErrors = false,
    maxFieldErrors = 10,
    includeRequestId = true,
    requestId,
    maxMessageLength = 500,
  } = options;

  // Classify the error
  const classified = classifyError(error);

  // Get the error code for i18n
  const errorCode = classified.errorCode;

  // Determine the message
  let message: string;

  // Try translation first if available
  if (t && errorCode) {
    try {
      // Get interpolation values if ApiError
      const interpolation = error instanceof ApiError ? error.interpolation : undefined;
      message = t(`errors.${errorCode}`, interpolation || {});
    } catch {
      message = getGenericMessage(getMessageType(classified.statusCode), locale);
    }
  } else {
    message = getGenericMessage(getMessageType(classified.statusCode), locale);
  }

  // Ensure message is safe (defense in depth)
  message = sanitizeErrorMessage(message, locale, maxMessageLength);

  // Build the safe error response
  const safeError: SafeApiError = {
    success: false,
    error: {
      message,
      messageKey: errorCode,
      statusCode: classified.statusCode,
    },
  };

  // Add request ID if enabled
  if (includeRequestId && requestId) {
    safeError.error.requestId = requestId;
  }

  // Add error code category
  safeError.error.code = getErrorCategory(classified.statusCode);

  // Add field errors for validation if allowed and operational
  if (allowFieldErrors && classified.classification === 'operational') {
    if (error instanceof ApiError && error.details) {
      const sanitizedDetails = sanitizeFieldErrors(error.details, maxFieldErrors);
      if (sanitizedDetails) {
        safeError.error.details = sanitizedDetails;
      }
    }
  }

  return safeError;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Get message type from status code
 */
function getMessageType(statusCode: number): string {
  switch (statusCode) {
    case StatusCodes.BAD_REQUEST:
    case StatusCodes.UNPROCESSABLE_ENTITY:
      return 'validationError';
    case StatusCodes.UNAUTHORIZED:
      return 'unauthorized';
    case StatusCodes.FORBIDDEN:
      return 'forbidden';
    case StatusCodes.NOT_FOUND:
      return 'notFound';
    case StatusCodes.CONFLICT:
      return 'conflict';
    case StatusCodes.TOO_MANY_REQUESTS:
      return 'rateLimited';
    case StatusCodes.SERVICE_UNAVAILABLE:
    case StatusCodes.BAD_GATEWAY:
    case StatusCodes.GATEWAY_TIMEOUT:
      return 'serviceUnavailable';
    default:
      return 'serverError';
  }
}

/**
 * Get error category code from status code
 */
function getErrorCategory(statusCode: number): string {
  if (statusCode >= 400 && statusCode < 500) {
    switch (statusCode) {
      case StatusCodes.UNAUTHORIZED:
        return 'AUTH_ERROR';
      case StatusCodes.FORBIDDEN:
        return 'PERMISSION_ERROR';
      case StatusCodes.NOT_FOUND:
        return 'NOT_FOUND';
      case StatusCodes.CONFLICT:
        return 'CONFLICT';
      case StatusCodes.TOO_MANY_REQUESTS:
        return 'RATE_LIMIT';
      case StatusCodes.BAD_REQUEST:
      case StatusCodes.UNPROCESSABLE_ENTITY:
        return 'VALIDATION_ERROR';
      default:
        return 'CLIENT_ERROR';
    }
  }
  return 'SERVER_ERROR';
}

/**
 * Create a safe error response directly (without an Error object)
 */
export function createSafeError(
  messageKey: ErrorCode,
  statusCode: number,
  locale: SupportedLocale = 'en',
  t?: TranslationFunction,
  interpolation?: Record<string, string | number>,
): SafeApiError {
  let message: string;

  if (t) {
    try {
      message = t(`errors.${messageKey}`, interpolation || {});
    } catch {
      message = getGenericMessage(getMessageType(statusCode), locale);
    }
  } else {
    message = getGenericMessage(getMessageType(statusCode), locale);
  }

  return {
    success: false,
    error: {
      message,
      messageKey,
      statusCode,
      code: getErrorCategory(statusCode),
    },
  };
}

/**
 * Check if an object looks like a safe API error (already sanitized)
 */
export function isSanitized(obj: unknown): obj is SafeApiError {
  if (!obj || typeof obj !== 'object') return false;

  const candidate = obj as SafeApiError;
  return (
    candidate.success === false &&
    typeof candidate.error === 'object' &&
    typeof candidate.error.message === 'string' &&
    typeof candidate.error.messageKey === 'string' &&
    typeof candidate.error.statusCode === 'number' &&
    !('stack' in candidate.error) // Stack should never be present
  );
}
