/**
 * Error Classification Module
 *
 * Classifies errors into categories for appropriate handling:
 * - Operational: Expected errors (validation, auth, not found)
 * - Programmer: Bugs (type errors, undefined access)
 * - External: Third-party failures (DB down, API timeout)
 *
 * @example
 * const classified = classifyError(error);
 * if (classified.shouldAlert) {
 *   await sendAlertToTelegram(error);
 * }
 */

import { StatusCodes } from 'http-status-codes';
import type {
  ErrorCode,
  ErrorClassification,
  ErrorSeverity,
  ClassifiedError,
} from '@boilerplate/types';
import { ApiError } from './index';
import {
  containsHighSeveritySensitiveInfo,
  getSensitivePatternCategory,
} from './sensitive-patterns';

// ============================================
// Error Name Classifications
// ============================================

/**
 * Error names that indicate operational errors
 */
const OPERATIONAL_ERROR_NAMES = new Set([
  'ApiError',
  'ValidationError',
  'AuthenticationError',
  'AuthorizationError',
  'NotFoundError',
  'ConflictError',
  'BadRequestError',
  'UnauthorizedError',
  'ForbiddenError',
  'RateLimitError',
  'PaymentError',
  'BusinessLogicError',
]);

/**
 * Error names that indicate programmer errors
 */
const PROGRAMMER_ERROR_NAMES = new Set([
  'TypeError',
  'ReferenceError',
  'SyntaxError',
  'RangeError',
  'URIError',
  'EvalError',
  'AssertionError',
]);

/**
 * Error names that indicate external system failures
 */
const EXTERNAL_ERROR_NAMES = new Set([
  'MongoNetworkError',
  'MongoServerSelectionError',
  'MongoTimeoutError',
  'SequelizeConnectionError',
  'SequelizeHostNotFoundError',
  'ConnectionError',
  'TimeoutError',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'NetworkError',
  'FetchError',
  'AxiosError',
]);

// ============================================
// Error Message Patterns
// ============================================

/**
 * Message patterns indicating external failures
 */
const EXTERNAL_MESSAGE_PATTERNS = [
  /connection (refused|reset|timeout)/i,
  /ECONNREFUSED/i,
  /ETIMEDOUT/i,
  /ENOTFOUND/i,
  /network (error|unreachable)/i,
  /service unavailable/i,
  /gateway timeout/i,
  /failed to fetch/i,
  /request timeout/i,
  /socket hang up/i,
];

/**
 * Message patterns indicating programmer errors
 */
const PROGRAMMER_MESSAGE_PATTERNS = [
  /cannot read propert(y|ies) of (undefined|null)/i,
  /is not a function/i,
  /is not defined/i,
  /unexpected token/i,
  /invalid argument/i,
  /assertion failed/i,
  /maximum call stack/i,
];

// ============================================
// Status Code Mappings
// ============================================

/**
 * HTTP status codes that indicate operational errors
 */
const OPERATIONAL_STATUS_CODES = new Set([
  StatusCodes.BAD_REQUEST, // 400
  StatusCodes.UNAUTHORIZED, // 401
  StatusCodes.PAYMENT_REQUIRED, // 402
  StatusCodes.FORBIDDEN, // 403
  StatusCodes.NOT_FOUND, // 404
  StatusCodes.METHOD_NOT_ALLOWED, // 405
  StatusCodes.NOT_ACCEPTABLE, // 406
  StatusCodes.CONFLICT, // 409
  StatusCodes.GONE, // 410
  StatusCodes.UNPROCESSABLE_ENTITY, // 422
  StatusCodes.TOO_MANY_REQUESTS, // 429
]);

/**
 * HTTP status codes that indicate external failures
 */
const EXTERNAL_STATUS_CODES = new Set([
  StatusCodes.BAD_GATEWAY, // 502
  StatusCodes.SERVICE_UNAVAILABLE, // 503
  StatusCodes.GATEWAY_TIMEOUT, // 504
]);

// ============================================
// Error Code Mappings
// ============================================

/**
 * Default error codes by classification
 */
const DEFAULT_ERROR_CODES: Record<ErrorClassification, ErrorCode> = {
  operational: 'validationFailed',
  programmer: 'serverError',
  external: 'serviceUnavailable',
};

// ============================================
// Severity Mappings
// ============================================

/**
 * Get severity based on classification and context
 */
function determineSeverity(
  classification: ErrorClassification,
  statusCode: number,
  hasSensitiveInfo: boolean,
): ErrorSeverity {
  // High severity sensitive data leaks are critical
  if (hasSensitiveInfo) {
    return 'critical';
  }

  switch (classification) {
    case 'operational':
      // Most operational errors are low severity
      if (statusCode === StatusCodes.TOO_MANY_REQUESTS) {
        return 'medium'; // Rate limiting might indicate attack
      }
      return 'low';

    case 'programmer':
      // Programmer errors are high severity - they're bugs
      return 'high';

    case 'external':
      // External failures depend on the service
      if (statusCode === StatusCodes.SERVICE_UNAVAILABLE) {
        return 'high';
      }
      return 'medium';

    default:
      return 'medium';
  }
}

// ============================================
// Main Classification Function
// ============================================

/**
 * Classify an error for appropriate handling
 *
 * @param error - The error to classify
 * @returns Classified error with metadata
 *
 * @example
 * try {
 *   await riskyOperation();
 * } catch (error) {
 *   const classified = classifyError(error);
 *   if (classified.shouldAlert) {
 *     await notifyTeam(error, classified);
 *   }
 * }
 */
export function classifyError(error: Error | ApiError | unknown): ClassifiedError {
  // Handle non-Error objects
  if (!(error instanceof Error)) {
    return {
      classification: 'programmer',
      severity: 'high',
      errorCode: 'serverError',
      shouldAlert: true,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
    };
  }

  const errorName = error.name || error.constructor?.name || 'Error';
  const message = error.message || '';

  // Check for sensitive information leaks
  const hasSensitiveInfo = containsHighSeveritySensitiveInfo(message);
  const sensitiveCategory = getSensitivePatternCategory(message);

  // Determine status code
  let statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
  if (error instanceof ApiError) {
    statusCode = error.statusCode;
  } else if ('statusCode' in error && typeof (error as any).statusCode === 'number') {
    statusCode = (error as any).statusCode;
  }

  // Determine classification
  let classification: ErrorClassification = 'programmer';
  let errorCode: ErrorCode = 'serverError';

  // Check if it's an ApiError with explicit classification
  if (error instanceof ApiError) {
    classification = error.isOperational ? 'operational' : 'programmer';
    errorCode = error.errorCode || getDefaultErrorCode(classification, statusCode);
  }
  // Check error name
  else if (OPERATIONAL_ERROR_NAMES.has(errorName)) {
    classification = 'operational';
    errorCode = getDefaultErrorCode('operational', statusCode);
  } else if (PROGRAMMER_ERROR_NAMES.has(errorName)) {
    classification = 'programmer';
    errorCode = 'serverError';
  } else if (EXTERNAL_ERROR_NAMES.has(errorName)) {
    classification = 'external';
    errorCode = 'serviceUnavailable';
  }
  // Check message patterns
  else if (EXTERNAL_MESSAGE_PATTERNS.some((p) => p.test(message))) {
    classification = 'external';
    errorCode = 'serviceUnavailable';
  } else if (PROGRAMMER_MESSAGE_PATTERNS.some((p) => p.test(message))) {
    classification = 'programmer';
    errorCode = 'serverError';
  }
  // Check status codes
  else if (OPERATIONAL_STATUS_CODES.has(statusCode)) {
    classification = 'operational';
    errorCode = getDefaultErrorCode('operational', statusCode);
  } else if (EXTERNAL_STATUS_CODES.has(statusCode)) {
    classification = 'external';
    errorCode = 'serviceUnavailable';
  }
  // Check for database errors via sensitive patterns
  else if (
    sensitiveCategory &&
    ['postgres', 'mongo', 'mysql', 'redis'].includes(sensitiveCategory)
  ) {
    classification = 'external';
    errorCode = 'serviceUnavailable';
  }

  // Determine severity
  const severity = determineSeverity(classification, statusCode, hasSensitiveInfo);

  // Determine if alerting is needed
  const shouldAlert =
    severity === 'critical' ||
    severity === 'high' ||
    hasSensitiveInfo ||
    classification === 'programmer';

  return {
    classification,
    severity,
    errorCode,
    shouldAlert,
    statusCode,
  };
}

/**
 * Get default error code based on classification and status code
 */
function getDefaultErrorCode(classification: ErrorClassification, statusCode: number): ErrorCode {
  // Map specific status codes to error codes
  switch (statusCode) {
    case StatusCodes.BAD_REQUEST:
      return 'validationFailed';
    case StatusCodes.UNAUTHORIZED:
      return 'unauthorized';
    case StatusCodes.FORBIDDEN:
      return 'forbidden';
    case StatusCodes.NOT_FOUND:
      return 'notFound';
    case StatusCodes.CONFLICT:
      return 'conflict';
    case StatusCodes.TOO_MANY_REQUESTS:
      return 'rateLimitExceeded';
    case StatusCodes.SERVICE_UNAVAILABLE:
      return 'serviceUnavailable';
    case StatusCodes.GATEWAY_TIMEOUT:
      return 'timeout';
    default:
      return DEFAULT_ERROR_CODES[classification];
  }
}

/**
 * Check if an error is operational (expected, can be shown to users)
 */
export function isOperationalError(error: Error | unknown): boolean {
  const classified = classifyError(error);
  return classified.classification === 'operational';
}

/**
 * Check if an error should trigger an alert
 */
export function shouldAlertOnError(error: Error | unknown): boolean {
  const classified = classifyError(error);
  return classified.shouldAlert;
}

/**
 * Get the i18n error code for an error
 */
export function getErrorCode(error: Error | unknown): ErrorCode {
  const classified = classifyError(error);
  return classified.errorCode;
}
