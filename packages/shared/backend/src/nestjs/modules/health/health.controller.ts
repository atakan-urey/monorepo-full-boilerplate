/**
 * Health Controller (NestJS)
 *
 * Exposes liveness and readiness endpoints.
 * - GET /health       - Basic liveness check (always 200 if process is alive)
 * - GET /health/ready - Readiness check (includes DB connectivity via TypeORM)
 */

import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
  type HealthCheckResult,
} from '@nestjs/terminus';
import { Public } from '../../decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  /**
   * Liveness probe.
   * Returns basic status, uptime, and version information.
   */
  @Get()
  @Public()
  check(): Record<string, unknown> {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      ...(process.env['APP_VERSION'] ? { version: process.env['APP_VERSION'] } : {}),
    };
  }

  /**
   * Readiness probe.
   * Verifies the application can serve traffic (DB connection is healthy).
   */
  @Get('ready')
  @Public()
  @HealthCheck()
  readiness(): Promise<HealthCheckResult> {
    return this.health.check([() => this.db.pingCheck('database')]);
  }
}
