/**
 * All Exceptions Filter (NestJS)
 *
 * Port of the Express createSecureErrorHandler.
 * Global exception filter that catches all exceptions, classifies them,
 * sanitizes output, and returns a secure error response.
 */

import {
  type ExceptionFilter,
  Catch,
  type ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { classifyError } from '../../errors/error-classifier';
import { sanitizeForClient } from '../../errors/error-sanitizer';
import { ApiError } from '../../errors';

export interface AllExceptionsFilterOptions {
  enableLogging?: boolean;
  isDevelopment?: boolean;
  logger?: {
    error: (message: string, meta?: Record<string, unknown>) => void;
    warn: (message: string, meta?: Record<string, unknown>) => void;
    info: (message: string, meta?: Record<string, unknown>) => void;
  };
  onCriticalError?: (error: unknown, details: unknown) => Promise<void>;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly enableLogging: boolean;
  private readonly isDevelopment: boolean;
  private readonly logger: AllExceptionsFilterOptions['logger'];
  private readonly onCriticalError: AllExceptionsFilterOptions['onCriticalError'];

  constructor(options: AllExceptionsFilterOptions = {}) {
    this.enableLogging = options.enableLogging ?? true;
    this.isDevelopment = options.isDevelopment ?? process.env['NODE_ENV'] === 'development';
    this.logger = options.logger;
    this.onCriticalError = options.onCriticalError;
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Record<string, unknown>>();
    const response = ctx.getResponse<{
      setHeader: (name: string, value: string) => void;
      status: (code: number) => { json: (body: unknown) => void };
    }>();

    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;
    const requestId =
      (request['requestId'] as string | undefined) ||
      (headers?.['x-request-id'] as string | undefined) ||
      'unknown';

    // Determine HTTP status code
    let statusCode: number;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
    } else if (exception instanceof ApiError) {
      statusCode = exception.statusCode;
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    }

    // Classify the error using the framework-agnostic classifier
    const classified = classifyError(exception);

    // Log the error
    if (this.enableLogging && this.logger) {
      const logContext: Record<string, unknown> = {
        ...(typeof requestId === 'string' ? { requestId } : {}),
        classification: classified.classification,
        severity: classified.severity,
        statusCode,
        path: request['path'],
        method: request['method'],
        ...(this.isDevelopment && exception instanceof Error
          ? {
              stack: exception.stack,
              originalMessage: exception.message,
            }
          : {}),
      };

      switch (classified.severity) {
        case 'critical':
        case 'high':
          this.logger.error('Error occurred', logContext);
          break;
        case 'medium':
          this.logger.warn('Error occurred', logContext);
          break;
        case 'low':
          this.logger.info('Operational error', logContext);
          break;
      }
    }

    // Trigger alert for critical errors
    if (classified.shouldAlert && this.onCriticalError) {
      Promise.resolve(
        this.onCriticalError(exception, {
          ...(typeof requestId === 'string' ? { requestId } : {}),
          classification: classified.classification,
          severity: classified.severity,
          path: request['path'],
          method: request['method'],
          timestamp: new Date().toISOString(),
        }),
      ).catch((alertError: unknown) => {
        this.logger?.warn?.('Critical error alert callback failed', {
          alertError: alertError instanceof Error ? alertError.message : String(alertError),
        });
      });
    }

    // Sanitize error for client using the framework-agnostic sanitizer
    const safeError = sanitizeForClient(exception, 'en', undefined, {
      allowFieldErrors: classified.classification === 'operational',
      includeRequestId: true,
      ...(typeof requestId === 'string' ? { requestId } : {}),
    });

    // Set response headers
    if (typeof requestId === 'string') {
      response.setHeader('X-Request-ID', requestId);
    }
    response.setHeader('Cache-Control', 'no-store');

    // Build the response body
    const responseBody = {
      success: false as const,
      error: {
        message: safeError.error.message,
        statusCode,
        ...(typeof requestId === 'string' ? { requestId } : {}),
        ...(safeError.error.code ? { code: safeError.error.code } : {}),
      },
    };

    response.status(statusCode).json(responseBody);
  }
}
