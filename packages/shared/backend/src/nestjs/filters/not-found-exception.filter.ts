/**
 * Not Found Exception Filter (NestJS)
 *
 * Catches NotFoundException specifically and returns a standard 404 response.
 */

import { type ExceptionFilter, Catch, type ArgumentsHost, NotFoundException } from '@nestjs/common';

@Catch(NotFoundException)
export class NotFoundExceptionFilter implements ExceptionFilter {
  catch(_exception: NotFoundException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{
      status: (code: number) => { json: (body: unknown) => void };
    }>();

    response.status(404).json({
      success: false,
      error: {
        message: 'Resource not found',
        statusCode: 404,
      },
    });
  }
}
