import winston from 'winston';

/**
 * Log levels:
 * - error: Error events that might still allow the application to continue running
 * - warn: Warning events that might lead to errors
 * - info: Informational messages that highlight the progress of the application
 * - http: HTTP request/response logs
 * - debug: Detailed information useful for debugging
 */

export interface LoggerConfig {
  service: string;
  logLevel?: string;
  nodeEnv?: string;
  enableLoki?: boolean;
  lokiHost?: string;
}

export interface LogMetadata {
  correlationId?: string;
  requestId?: string;
  userId?: string;
  duration?: number;
  statusCode?: number;
  method?: string;
  path?: string;
  error?: Error;
  [key: string]: unknown;
}

/**
 * Custom log format for console output
 */
const consoleLogFormat = winston.format.printf(
  ({ level, message, timestamp, service, correlationId, ...meta }) => {
    let log = `${timestamp} [${service}] ${level}: ${message}`;

    if (correlationId) {
      log += ` [CID:${correlationId}]`;
    }

    // Add metadata if exists (exclude internal winston fields)
    const metaKeys = Object.keys(meta).filter(
      (key) => !['service', 'environment', 'version', 'hostname'].includes(key),
    );

    if (metaKeys.length > 0) {
      const cleanMeta: Record<string, unknown> = {};
      metaKeys.forEach((key) => (cleanMeta[key] = meta[key]));
      log += ` ${JSON.stringify(cleanMeta)}`;
    }

    return log;
  },
);

/**
 * Creates a Winston logger instance with consistent formatting
 * and multiple transports (Console, Loki)
 */
export const createLogger = (config: LoggerConfig): winston.Logger => {
  const {
    service,
    logLevel = process.env['LOG_LEVEL'] || 'info',
    nodeEnv = process.env['NODE_ENV'] || 'development',
    enableLoki = false,
    lokiHost,
  } = config;

  const isProduction = nodeEnv === 'production';
  const transports: winston.transport[] = [];

  // Console transport (always present)
  if (isProduction) {
    transports.push(
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.errors({ stack: true }),
          winston.format.json(),
        ),
      }),
    );
  } else {
    transports.push(
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.errors({ stack: true }),
          consoleLogFormat,
        ),
      }),
    );
  }

  const logger = winston.createLogger({
    level: logLevel,
    defaultMeta: {
      service,
      environment: nodeEnv,
      version: process.env['SERVICE_VERSION'] || '1.0.0',
      hostname: process.env['HOSTNAME'] || 'localhost',
    },
    transports,
    exitOnError: false,
  });

  // Add Loki transport if configured (async, non-blocking)
  if (enableLoki && lokiHost) {
    addLokiTransport(logger, lokiHost, service, nodeEnv);
  }

  return logger;
};

/**
 * Add Loki transport via dynamic import (optional peer dependency)
 */
function addLokiTransport(
  winstonLogger: winston.Logger,
  host: string,
  service: string,
  environment: string,
): void {
  // @ts-expect-error -- winston-loki is optional peer dependency
  import('winston-loki')
    .then((module) => {
      const LokiTransport = module.default;
      winstonLogger.add(
        new LokiTransport({
          host,
          labels: { service, environment },
          json: true,
          batching: true,
          interval: 5,
        }),
      );
    })
    .catch((err: unknown) => {
      // Use console.error since this IS the logger setup
      console.error('Failed to initialize Loki transport:', err);
    });
}

/**
 * Logger wrapper class with utility methods
 */
export class Logger {
  private logger: winston.Logger;
  private service: string;

  constructor(config: LoggerConfig) {
    this.service = config.service;
    this.logger = createLogger(config);
  }

  info(message: string, meta?: LogMetadata): void {
    this.logger.info(message, meta);
  }

  error(message: string, error?: Error | LogMetadata, meta?: LogMetadata): void {
    if (error instanceof Error) {
      this.logger.error(message, {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        ...meta,
      });
    } else {
      this.logger.error(message, error);
    }
  }

  warn(message: string, meta?: LogMetadata): void {
    this.logger.warn(message, meta);
  }

  debug(message: string, meta?: LogMetadata): void {
    this.logger.debug(message, meta);
  }

  http(message: string, meta?: LogMetadata): void {
    this.logger.http(message, meta);
  }

  child(meta: LogMetadata): Logger {
    const childLogger = this.logger.child(meta);
    const logger = new Logger({ service: this.service });
    logger.logger = childLogger;
    return logger;
  }

  getWinstonLogger(): winston.Logger {
    return this.logger;
  }
}

/**
 * Default logger instance
 */
export const defaultLogger = new Logger({
  service: 'shared-backend',
});
