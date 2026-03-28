import { Logger } from './logger';

export enum HealthStatus {
  HEALTHY = 'healthy',
  UNHEALTHY = 'unhealthy',
  DEGRADED = 'degraded',
}

export interface HealthCheckResponse {
  status: HealthStatus;
  timestamp: string;
  uptime: number;
  service: string;
  version: string;
  checks?: {
    [key: string]: {
      status: HealthStatus;
      message?: string;
      responseTime?: number;
    };
  };
}

export type HealthCheckFunction = () => Promise<{
  status: HealthStatus;
  message?: string;
}>;

export interface HealthCheckOptions {
  serviceName: string;
  version?: string;
  checks?: {
    [key: string]: HealthCheckFunction;
  };
  logger?: Logger;
}

/**
 * Run health checks and return the result.
 * Framework-agnostic — can be used from any HTTP framework (NestJS, Express, Fastify, etc.)
 *
 * @example NestJS Controller
 * ```typescript
 * import { Controller, Get } from '@nestjs/common';
 * import { runHealthChecks, HealthStatus } from '@boilerplate/shared-backend/observability';
 *
 * @Controller('health')
 * export class HealthController {
 *   @Get()
 *   liveness() {
 *     return getLivenessResponse({ serviceName: 'my-service' });
 *   }
 *
 *   @Get('ready')
 *   async readiness() {
 *     return runHealthChecks({
 *       serviceName: 'my-service',
 *       checks: {
 *         database: async () => ({ status: HealthStatus.HEALTHY }),
 *       },
 *     });
 *   }
 * }
 * ```
 */
export const runHealthChecks = async (
  options: HealthCheckOptions,
): Promise<{ statusCode: number; response: HealthCheckResponse }> => {
  const {
    serviceName,
    version = process.env['SERVICE_VERSION'] || '1.0.0',
    checks = {},
    logger,
  } = options;

  const checksResults: HealthCheckResponse['checks'] = {};
  let overallStatus = HealthStatus.HEALTHY;

  for (const [name, checkFn] of Object.entries(checks)) {
    const checkStartTime = Date.now();

    try {
      const result = await checkFn();
      const responseTime = Date.now() - checkStartTime;

      checksResults[name] = {
        status: result.status,
        ...(result.message ? { message: result.message } : {}),
        responseTime,
      };

      if (result.status === HealthStatus.UNHEALTHY) {
        overallStatus = HealthStatus.UNHEALTHY;
      } else if (
        result.status === HealthStatus.DEGRADED &&
        overallStatus !== HealthStatus.UNHEALTHY
      ) {
        overallStatus = HealthStatus.DEGRADED;
      }
    } catch (error) {
      const responseTime = Date.now() - checkStartTime;

      checksResults[name] = {
        status: HealthStatus.UNHEALTHY,
        message: error instanceof Error ? error.message : 'Health check failed',
        responseTime,
      };

      overallStatus = HealthStatus.UNHEALTHY;

      if (logger) {
        logger.error(`Health check failed: ${name}`, error as Error);
      }
    }
  }

  const response: HealthCheckResponse = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - _healthCheckStartTime) / 1000),
    service: serviceName,
    version,
    checks: checksResults,
  };

  const statusCode = overallStatus === HealthStatus.UNHEALTHY ? 503 : 200;
  return { statusCode, response };
};

/**
 * Get a simple liveness response.
 * Framework-agnostic — returns data that can be sent from any HTTP handler.
 */
export const getLivenessResponse = (options: {
  serviceName: string;
  version?: string;
}): HealthCheckResponse => {
  const version = options.version || process.env['SERVICE_VERSION'] || '1.0.0';

  return {
    status: HealthStatus.HEALTHY,
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - _healthCheckStartTime) / 1000),
    service: options.serviceName,
    version,
  };
};

/**
 * Module-level start time for uptime calculation.
 * Initialized when the module is first imported.
 */
const _healthCheckStartTime = Date.now();
