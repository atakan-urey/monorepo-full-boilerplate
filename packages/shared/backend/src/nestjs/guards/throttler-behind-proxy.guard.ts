import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Throttler guard that correctly reads the client IP from behind a reverse proxy.
 *
 * Uses `req.ips` (populated by Express when `trust proxy` is enabled) to get
 * the original client IP. Falls back to `req.ip` when not behind a proxy.
 *
 * @example
 * ```typescript
 * // In your NestJS module
 * @Module({
 *   providers: [
 *     { provide: APP_GUARD, useClass: ThrottlerBehindProxyGuard },
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const ips = req['ips'] as string[] | undefined;
    const ip = req['ip'] as string | undefined;

    const tracker = ips && ips.length > 0 ? ips[0]! : (ip ?? 'unknown');

    return Promise.resolve(tracker);
  }
}
