/**
 * Logging Interceptor (NestJS)
 *
 * Port of the Express requestLoggerMiddleware.
 * Logs incoming request info and response duration/status.
 */

import {
  Injectable,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
} from '@nestjs/common';
import { type Observable, tap } from 'rxjs';

export interface LoggingInterceptorOptions {
  logger: {
    http: (message: string, meta?: Record<string, unknown>) => void;
  };
  skipPaths?: string[];
  logRequestBody?: boolean;
  logResponseBody?: boolean;
}

const DEFAULT_SKIP_PATHS = ['/health', '/health/ready', '/metrics', '/favicon.ico'];

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger: LoggingInterceptorOptions['logger'];
  private readonly skipPaths: string[];
  private readonly logRequestBody: boolean;
  private readonly logResponseBody: boolean;

  constructor(options: LoggingInterceptorOptions) {
    this.logger = options.logger;
    this.skipPaths = options.skipPaths ?? DEFAULT_SKIP_PATHS;
    this.logRequestBody = options.logRequestBody ?? false;
    this.logResponseBody = options.logResponseBody ?? false;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Record<string, unknown>>();
    const response = ctx.getResponse<{ statusCode: number }>();

    const path = request['path'] as string | undefined;
    if (path && this.skipPaths.includes(path)) {
      return next.handle();
    }

    const startTime = Date.now();
    const method = request['method'] as string | undefined;
    const url = request['url'] as string | undefined;
    const correlationId = request['correlationId'] as string | undefined;
    const requestId = request['requestId'] as string | undefined;
    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;
    const socket = request['socket'] as { remoteAddress?: string } | undefined;
    const ip = (request['ip'] as string | undefined) ?? socket?.remoteAddress;

    this.logger.http('Incoming request', {
      ...(correlationId ? { correlationId } : {}),
      ...(requestId ? { requestId } : {}),
      method,
      url,
      path,
      ip,
      userAgent: headers?.['user-agent'],
      // WARNING: Never enable logRequestBody in production — may log passwords, tokens, PII
      ...(this.logRequestBody ? { body: request['body'] } : {}),
    });

    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = Date.now() - startTime;

          this.logger.http('Request completed', {
            ...(correlationId ? { correlationId } : {}),
            ...(requestId ? { requestId } : {}),
            method,
            path,
            statusCode: response.statusCode,
            duration,
            ...(this.logResponseBody ? { responseBody: data } : {}),
          });
        },
        error: (error: unknown) => {
          const duration = Date.now() - startTime;

          this.logger.http('Request failed', {
            ...(correlationId ? { correlationId } : {}),
            ...(requestId ? { requestId } : {}),
            method,
            path,
            statusCode: response.statusCode,
            duration,
            error: error instanceof Error ? error.message : String(error),
          });
        },
      }),
    );
  }
}
