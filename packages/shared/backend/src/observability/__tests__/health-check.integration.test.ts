import { runHealthChecks, getLivenessResponse, HealthStatus } from '../health-check';
import { Logger } from '../logger';

describe('Health Check - Integration', () => {
  let mockLogger: Logger;

  beforeEach(() => {
    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      http: jest.fn(),
      child: jest.fn().mockReturnThis(),
    } as unknown as Logger;
  });

  describe('getLivenessResponse', () => {
    it('should return healthy status with service info', () => {
      const response = getLivenessResponse({
        serviceName: 'test-service',
        version: '1.0.0',
      });

      expect(response).toMatchObject({
        status: 'healthy',
        service: 'test-service',
        version: '1.0.0',
      });
      expect(response.timestamp).toBeDefined();
      expect(response.uptime).toBeDefined();
    });

    it('should use default version from env if not provided', () => {
      const response = getLivenessResponse({
        serviceName: 'test-service',
      });

      expect(response.version).toBeDefined();
    });
  });

  describe('runHealthChecks', () => {
    it('should return healthy when all checks pass', async () => {
      const { statusCode, response } = await runHealthChecks({
        serviceName: 'test-service',
        logger: mockLogger,
        checks: {
          database: async () => ({ status: HealthStatus.HEALTHY }),
          cache: async () => ({ status: HealthStatus.HEALTHY }),
        },
      });

      expect(statusCode).toBe(200);
      expect(response.status).toBe('healthy');
      expect(response.checks!['database']!.status).toBe('healthy');
      expect(response.checks!['cache']!.status).toBe('healthy');
    });

    it('should return degraded when some checks are degraded', async () => {
      const { statusCode, response } = await runHealthChecks({
        serviceName: 'test-service',
        logger: mockLogger,
        checks: {
          database: async () => ({ status: HealthStatus.HEALTHY }),
          cache: async () => ({
            status: HealthStatus.DEGRADED,
            message: 'High latency',
          }),
        },
      });

      expect(statusCode).toBe(200);
      expect(response.status).toBe('degraded');
      expect(response.checks!['cache']!.status).toBe('degraded');
      expect(response.checks!['cache']!.message).toBe('High latency');
    });

    it('should return unhealthy (503) when critical check fails', async () => {
      const { statusCode, response } = await runHealthChecks({
        serviceName: 'test-service',
        logger: mockLogger,
        checks: {
          database: async () => ({
            status: HealthStatus.UNHEALTHY,
            message: 'Connection refused',
          }),
          cache: async () => ({ status: HealthStatus.HEALTHY }),
        },
      });

      expect(statusCode).toBe(503);
      expect(response.status).toBe('unhealthy');
      expect(response.checks!['database']!.status).toBe('unhealthy');
    });

    it('should handle check errors gracefully', async () => {
      const { statusCode, response } = await runHealthChecks({
        serviceName: 'test-service',
        logger: mockLogger,
        checks: {
          errorCheck: async () => {
            throw new Error('Unexpected error');
          },
        },
      });

      expect(statusCode).toBe(503);
      expect(response.checks!['errorCheck']!.status).toBe('unhealthy');
      expect(response.checks!['errorCheck']!.message).toBe('Unexpected error');
    });

    it('should return healthy when no checks are configured', async () => {
      const { statusCode, response } = await runHealthChecks({
        serviceName: 'test-service',
        logger: mockLogger,
      });

      expect(statusCode).toBe(200);
      expect(response.status).toBe('healthy');
    });

    it('should include response time for each check', async () => {
      const { statusCode, response } = await runHealthChecks({
        serviceName: 'test-service',
        logger: mockLogger,
        checks: {
          slowCheck: async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
            return { status: HealthStatus.HEALTHY };
          },
        },
      });

      expect(statusCode).toBe(200);
      expect(response.checks!['slowCheck']!.responseTime).toBeGreaterThanOrEqual(10);
    });
  });

  describe('Health Status Enum', () => {
    it('should have correct status values', () => {
      expect(HealthStatus.HEALTHY).toBe('healthy');
      expect(HealthStatus.UNHEALTHY).toBe('unhealthy');
      expect(HealthStatus.DEGRADED).toBe('degraded');
    });
  });
});
