import { StatusCodes, getReasonPhrase } from 'http-status-codes';
import type { ErrorCode, SupportedLocale, LocalizedApiError } from '@boilerplate/types';

// Re-export error handling utilities
export * from './sensitive-patterns';
export * from './error-classifier';
export * from './error-sanitizer';

/**
 * Options for creating localized API errors
 */
export interface LocalizedErrorOptions {
  /** Error code for i18n lookup */
  errorCode?: ErrorCode;
  /** Interpolation values for the error message */
  interpolation?: Record<string, string | number> | undefined;
}

/**
 * Base API Error class with i18n support
 *
 * @example
 * ```typescript
 * // Simple error
 * throw ApiError.notFound('User not found');
 *
 * // Localized error
 * throw ApiError.notFoundWithCode('notFound', { resource: 'User' });
 * ```
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: Record<string, unknown>;
  public readonly errorCode?: ErrorCode;
  public readonly interpolation?: Record<string, string | number>;

  constructor(
    message: string,
    statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR,
    isOperational: boolean = true,
    details?: Record<string, unknown>,
    options?: LocalizedErrorOptions,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    if (details) {
      this.details = details;
    }
    if (options?.errorCode) {
      this.errorCode = options.errorCode;
    }
    if (options?.interpolation) {
      this.interpolation = options.interpolation;
    }

    Object.setPrototypeOf(this, ApiError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  // ============================================
  // Standard Factory Methods (backward compatible)
  // ============================================

  static badRequest(message: string = 'Bad Request', details?: Record<string, unknown>) {
    return new ApiError(message, StatusCodes.BAD_REQUEST, true, details);
  }

  static unauthorized(message: string = 'Unauthorized') {
    return new ApiError(message, StatusCodes.UNAUTHORIZED, true, undefined, {
      errorCode: 'unauthorized',
    });
  }

  static forbidden(message: string = 'Forbidden') {
    return new ApiError(message, StatusCodes.FORBIDDEN, true, undefined, {
      errorCode: 'forbidden',
    });
  }

  static notFound(message: string = 'Not Found') {
    return new ApiError(message, StatusCodes.NOT_FOUND, true, undefined, {
      errorCode: 'notFound',
    });
  }

  static conflict(message: string = 'Conflict', details?: Record<string, unknown>) {
    return new ApiError(message, StatusCodes.CONFLICT, true, details, {
      errorCode: 'conflict',
    });
  }

  static unprocessableEntity(
    message: string = 'Unprocessable Entity',
    details?: Record<string, unknown>,
  ) {
    return new ApiError(message, StatusCodes.UNPROCESSABLE_ENTITY, true, details, {
      errorCode: 'validationFailed',
    });
  }

  static tooManyRequests(message: string = 'Too Many Requests') {
    return new ApiError(message, StatusCodes.TOO_MANY_REQUESTS, true, undefined, {
      errorCode: 'rateLimitExceeded',
    });
  }

  static internal(message: string = 'Internal Server Error') {
    return new ApiError(message, StatusCodes.INTERNAL_SERVER_ERROR, false, undefined, {
      errorCode: 'serverError',
    });
  }

  static serviceUnavailable(message: string = 'Service Unavailable') {
    return new ApiError(message, StatusCodes.SERVICE_UNAVAILABLE, false, undefined, {
      errorCode: 'serviceUnavailable',
    });
  }

  // ============================================
  // Localized Factory Methods (with error codes)
  // ============================================

  /**
   * Create unauthorized error with error code
   */
  static unauthorizedWithCode(
    errorCode: ErrorCode = 'unauthorized',
    interpolation?: Record<string, string | number>,
  ) {
    return new ApiError('Unauthorized', StatusCodes.UNAUTHORIZED, true, undefined, {
      errorCode,
      interpolation,
    });
  }

  /**
   * Create forbidden error with error code
   */
  static forbiddenWithCode(
    errorCode: ErrorCode = 'forbidden',
    interpolation?: Record<string, string | number>,
  ) {
    return new ApiError('Forbidden', StatusCodes.FORBIDDEN, true, undefined, {
      errorCode,
      interpolation,
    });
  }

  /**
   * Create not found error with error code
   */
  static notFoundWithCode(
    errorCode: ErrorCode = 'notFound',
    interpolation?: Record<string, string | number>,
  ) {
    return new ApiError('Not Found', StatusCodes.NOT_FOUND, true, undefined, {
      errorCode,
      interpolation,
    });
  }

  /**
   * Create validation error with error code
   */
  static validationWithCode(
    errorCode: ErrorCode = 'validationFailed',
    details?: Record<string, unknown>,
    interpolation?: Record<string, string | number>,
  ) {
    return new ApiError('Validation Failed', StatusCodes.BAD_REQUEST, true, details, {
      errorCode,
      interpolation,
    });
  }

  /**
   * Create rate limit error with error code
   */
  static rateLimitWithCode(seconds?: number, errorCode: ErrorCode = 'rateLimitExceeded') {
    return new ApiError('Too Many Requests', StatusCodes.TOO_MANY_REQUESTS, true, undefined, {
      errorCode,
      interpolation: seconds ? { seconds } : undefined,
    });
  }

  // ============================================
  // Serialization Methods
  // ============================================

  /**
   * Convert to JSON (backward compatible)
   */
  toJSON() {
    return {
      success: false,
      error: {
        message: this.message,
        statusCode: this.statusCode,
        status: getReasonPhrase(this.statusCode),
        ...(this.errorCode && { messageKey: this.errorCode }),
        ...(this.details && { details: this.details }),
        ...(process.env['NODE_ENV'] === 'development' && { stack: this.stack }),
      },
    };
  }

  /**
   * Convert to localized JSON response
   *
   * @param locale - Target locale for message translation
   * @param t - Translation function (usually from req.t)
   */
  toLocalizedJSON(
    _locale: SupportedLocale,
    t?: (key: string, options?: Record<string, unknown>) => string,
  ): { success: false; error: LocalizedApiError } {
    // If translation function provided and error code exists, translate
    // Note: locale param reserved for future direct i18nService usage
    let message = this.message;
    if (t && this.errorCode) {
      message = t(`errors.${this.errorCode}`, this.interpolation);
    }

    return {
      success: false,
      error: {
        message,
        messageKey: this.errorCode || 'serverError',
        statusCode: this.statusCode,
        status: getReasonPhrase(this.statusCode),
        ...(this.details && { details: this.details }),
        ...(this.interpolation && { interpolation: this.interpolation }),
      },
    };
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, StatusCodes.BAD_REQUEST, true, details, {
      errorCode: 'validationFailed',
    });
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string = 'Authentication failed', errorCode?: ErrorCode) {
    super(message, StatusCodes.UNAUTHORIZED, true, undefined, {
      errorCode: errorCode || 'unauthorized',
    });
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class AuthorizationError extends ApiError {
  constructor(message: string = 'Access denied', errorCode?: ErrorCode) {
    super(message, StatusCodes.FORBIDDEN, true, undefined, {
      errorCode: errorCode || 'forbidden',
    });
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, StatusCodes.NOT_FOUND, true, undefined, {
      errorCode: 'notFound',
      interpolation: { resource },
    });
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class ConflictError extends ApiError {
  constructor(message: string = 'Resource already exists', resource?: string) {
    super(message, StatusCodes.CONFLICT, true, undefined, {
      errorCode: resource ? 'alreadyExists' : 'conflict',
      interpolation: resource ? { resource } : undefined,
    });
    Object.setPrototypeOf(this, ConflictError.prototype);
  }
}
