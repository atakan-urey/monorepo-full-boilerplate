/**
 * Metrics Interceptor (NestJS)
 *
 * Port of the Express metricsMiddleware.
 * Tracks HTTP requests in progress, duration, total count, and errors.
 */

import {
  Injectable,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
} from '@nestjs/common';
import { type Observable, tap } from 'rxjs';
import type { Metrics } from '../../observability/metrics';

const DEFAULT_SKIP_PATHS = ['/health', '/metrics', '/favicon.ico'];

/**
 * Normalize route path to reduce metric label cardinality.
 * Replaces UUIDs, numeric IDs, and MongoDB ObjectIDs with `:id`.
 */
function normalizeRoute(url: string): string {
  return url
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
    .replace(/\/\d+/g, '/:id')
    .replace(/\/[0-9a-f]{24}/g, '/:id');
}

export interface MetricsInterceptorOptions {
  metrics: Metrics;
  skipPaths?: string[];
  normalizeRoutes?: boolean;
}

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  private readonly metrics: Metrics;
  private readonly skipPaths: string[];
  private readonly normalizeRoutes: boolean;

  constructor(options: MetricsInterceptorOptions) {
    this.metrics = options.metrics;
    this.skipPaths = options.skipPaths ?? DEFAULT_SKIP_PATHS;
    this.normalizeRoutes = options.normalizeRoutes ?? true;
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
    const method = (request['method'] as string | undefined) ?? 'UNKNOWN';
    const routeObj = request['route'] as { path?: string } | undefined;
    let route = routeObj?.path ?? path ?? '/';

    if (this.normalizeRoutes && !routeObj) {
      route = normalizeRoute(route);
    }

    this.metrics.httpRequestsInProgress.inc({ method, route });

    const recordMetrics = (statusCode: number): void => {
      const duration = (Date.now() - startTime) / 1000;
      const statusCodeStr = statusCode.toString();

      this.metrics.httpRequestsInProgress.dec({ method, route });
      this.metrics.httpRequestDuration.observe(
        { method, route, status_code: statusCodeStr },
        duration,
      );
      this.metrics.httpRequestTotal.inc({ method, route, status_code: statusCodeStr });

      if (statusCode >= 400) {
        const errorType = statusCode >= 500 ? 'server_error' : 'client_error';
        this.metrics.httpRequestErrors.inc({
          method,
          route,
          status_code: statusCodeStr,
          error_type: errorType,
        });
      }
    };

    return next.handle().pipe(
      tap({
        next: () => {
          recordMetrics(response.statusCode);
        },
        error: () => {
          recordMetrics(response.statusCode >= 400 ? response.statusCode : 500);
        },
      }),
    );
  }
}
