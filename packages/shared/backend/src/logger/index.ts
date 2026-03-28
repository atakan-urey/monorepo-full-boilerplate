import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp, stack, ...metadata }) => {
  let log = `${timestamp} [${level}]: ${message}`;

  if (Object.keys(metadata).length > 0) {
    log += ` ${JSON.stringify(metadata)}`;
  }

  if (stack) {
    log += `\n${stack}`;
  }

  return log;
});

export const createLogger = (service: string) => {
  const isProduction = process.env['NODE_ENV'] === 'production';

  const logger = winston.createLogger({
    level: process.env['LOG_LEVEL'] || 'info',
    defaultMeta: { service },
    format: combine(
      errors({ stack: true }),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      ...(isProduction ? [winston.format.json()] : [logFormat]),
    ),
    transports: [
      new winston.transports.Console({
        format: isProduction
          ? combine(timestamp(), errors({ stack: true }), winston.format.json())
          : combine(colorize({ all: true }), logFormat),
      }),
    ],
  });

  return logger;
};

export const logger = createLogger('app');

export type Logger = ReturnType<typeof createLogger>;
