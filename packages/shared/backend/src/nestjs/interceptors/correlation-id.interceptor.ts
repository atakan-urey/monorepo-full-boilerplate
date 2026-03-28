/**
 * Correlation ID Interceptor (NestJS)
 *
 * Port of the Express correlationIdMiddleware.
 * Reads or generates correlation and request IDs, attaches them
 * to the request object and sets response headers.
 */

import {
  Injectable,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
} from '@nestjs/common';
import { type Observable } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

export const CORRELATION_ID_HEADER = 'x-correlation-id';
export const REQUEST_ID_HEADER = 'x-request-id';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Record<string, unknown>>();
    const response = ctx.getResponse<{ setHeader: (name: string, value: string) => void }>();

    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;

    const correlationId = (headers?.[CORRELATION_ID_HEADER] as string | undefined) || uuidv4();

    const requestId = (headers?.[REQUEST_ID_HEADER] as string | undefined) || uuidv4();

    request['correlationId'] = correlationId;
    request['requestId'] = requestId;

    response.setHeader('X-Correlation-ID', correlationId);
    response.setHeader('X-Request-ID', requestId);

    return next.handle();
  }
}
