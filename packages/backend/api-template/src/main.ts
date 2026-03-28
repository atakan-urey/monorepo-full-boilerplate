import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import {
  AllExceptionsFilter,
  CorrelationIdInterceptor,
  LoggingInterceptor,
  MetricsInterceptor,
  setupNestSwagger,
} from '@boilerplate/shared-backend/nestjs';
import {
  ObservabilityLogger as Logger,
  initializeMetrics,
  ShutdownManager,
  SHUTDOWN_PRIORITIES,
} from '@boilerplate/shared-backend';
import { AppModule } from './app.module';

const SERVICE_NAME = 'api-service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const configService = app.get(ConfigService);

  const port = configService.get<number>('PORT', 3000);
  const corsOrigin = configService.get<string>('CORS_ORIGIN', 'http://localhost:3000');
  const apiVersion = configService.get<string>('API_VERSION', 'v1');
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const logLevel = configService.get<string>('LOG_LEVEL', 'info');
  const serviceVersion = configService.get<string>('SERVICE_VERSION', '1.0.0');

  // Logger
  const logger = new Logger({
    service: SERVICE_NAME,
    logLevel,
    nodeEnv,
  });

  // Metrics
  const metrics = initializeMetrics({
    serviceName: SERVICE_NAME,
    enableDefaultMetrics: true,
  });

  // Security middleware
  app.use(helmet());
  app.enableCors({
    origin: corsOrigin.split(','),
    credentials: true,
  });
  app.use(compression());
  app.use(cookieParser());

  // Global prefix (exclude health, metrics, and webhook routes)
  app.setGlobalPrefix(`api/${apiVersion}`, {
    exclude: ['health', 'health/ready', 'metrics', 'webhooks/alertmanager/(.*)'],
  });

  // Global filters & interceptors
  app.useGlobalFilters(
    new AllExceptionsFilter({
      enableLogging: true,
      isDevelopment: nodeEnv === 'development',
      logger,
    }),
  );
  app.useGlobalInterceptors(
    new CorrelationIdInterceptor(),
    new MetricsInterceptor({
      metrics,
      skipPaths: ['/health', '/health/ready', '/metrics', '/favicon.ico'],
    }),
    new LoggingInterceptor({
      logger,
      skipPaths: ['/health', '/health/ready', '/metrics', '/favicon.ico'],
      logRequestBody: nodeEnv === 'development',
    }),
  );

  // Swagger
  if (nodeEnv !== 'test') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setupNestSwagger(app as any, {
      title: `${SERVICE_NAME} API`,
      version: serviceVersion,
      description: 'API documentation with OpenAPI 3.0 specification',
      servers: [{ url: `http://localhost:${port}`, description: 'Development server' }],
      tags: [
        { name: 'Auth', description: 'Authentication endpoints' },
        { name: 'Products', description: 'Product management' },
        { name: 'Health', description: 'Health check endpoints' },
      ],
    });
  }

  // Graceful shutdown
  app.enableShutdownHooks();

  const shutdownManager = ShutdownManager.getInstance({ timeoutMs: 30000 });

  shutdownManager.attachSignalHandlers();

  await app.listen(port);
  logger.info('Application started', {
    service: SERVICE_NAME,
    port,
    environment: nodeEnv,
    apiVersion,
  });
}

void bootstrap();
