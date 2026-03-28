/**
 * Common Test Setup Utilities
 */

/**
 * Creates a mock logger instance
 */
const createMockLogger = () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  http: jest.fn(),
  child: jest.fn().mockReturnThis(),
});

/**
 * Creates a mock DataSource for TypeORM
 */
const createMockDataSource = () => ({
  initialize: jest.fn().mockResolvedValue(undefined),
  destroy: jest.fn().mockResolvedValue(undefined),
  isInitialized: false,
  getRepository: jest.fn(),
  createQueryRunner: jest.fn().mockReturnValue({
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
  }),
});

/**
 * Creates a mock Redis client
 */
const createMockRedisClient = () => ({
  on: jest.fn().mockReturnThis(),
  connect: jest.fn().mockResolvedValue(undefined),
  disconnect: jest.fn().mockResolvedValue(undefined),
  quit: jest.fn().mockResolvedValue(undefined),
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  exists: jest.fn().mockResolvedValue(0),
  expire: jest.fn().mockResolvedValue(1),
  ttl: jest.fn().mockResolvedValue(-1),
  keys: jest.fn().mockResolvedValue([]),
  flushAll: jest.fn().mockResolvedValue('OK'),
  duplicate: jest.fn().mockReturnThis(),
  subscribe: jest.fn().mockResolvedValue(undefined),
  unsubscribe: jest.fn().mockResolvedValue(undefined),
  publish: jest.fn().mockResolvedValue(0),
  hget: jest.fn().mockResolvedValue(null),
  hset: jest.fn().mockResolvedValue(1),
  hgetall: jest.fn().mockResolvedValue({}),
  hdel: jest.fn().mockResolvedValue(1),
  sadd: jest.fn().mockResolvedValue(1),
  smembers: jest.fn().mockResolvedValue([]),
  srem: jest.fn().mockResolvedValue(1),
});

// Export mock factories for test usage
export { createMockLogger, createMockDataSource, createMockRedisClient };

/**
 * Setup mock TypeORM
 */
export const mockTypeORM = () => {
  jest.mock('typeorm', () => ({
    DataSource: jest.fn().mockImplementation(() => createMockDataSource()),
    Entity: () => jest.fn(),
    Column: () => jest.fn(),
    PrimaryGeneratedColumn: () => jest.fn(),
    CreateDateColumn: () => jest.fn(),
    UpdateDateColumn: () => jest.fn(),
    DeleteDateColumn: () => jest.fn(),
    ManyToOne: () => jest.fn(),
    OneToMany: () => jest.fn(),
    OneToOne: () => jest.fn(),
    ManyToMany: () => jest.fn(),
    JoinColumn: () => jest.fn(),
    JoinTable: () => jest.fn(),
    Index: () => jest.fn(),
    Unique: () => jest.fn(),
    BeforeInsert: () => jest.fn(),
    BeforeUpdate: () => jest.fn(),
    AfterLoad: () => jest.fn(),
  }));
};

/**
 * Setup mock Redis
 */
export const mockRedis = () => {
  jest.mock('ioredis', () => {
    return jest.fn().mockImplementation(() => createMockRedisClient());
  });
};

/**
 * Setup mock Winston logger
 */
export const mockLogger = () => {
  jest.mock('winston', () => ({
    createLogger: jest.fn().mockReturnValue(createMockLogger()),
    format: {
      combine: jest.fn(),
      timestamp: jest.fn(),
      json: jest.fn(),
      colorize: jest.fn(),
      printf: jest.fn(),
      errors: jest.fn(),
    },
    transports: {
      Console: jest.fn(),
      File: jest.fn(),
    },
  }));
};

/**
 * Setup mock environment variables
 */
export const setupTestEnv = (env: Record<string, string> = {}) => {
  const originalEnv = process.env;

  beforeAll(() => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      ...env,
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });
};

/**
 * Wait for a condition to be true
 */
export const waitFor = async (
  condition: () => boolean | Promise<boolean>,
  timeout = 5000,
  interval = 100,
): Promise<void> => {
  const startTime = Date.now();

  while (!(await condition())) {
    if (Date.now() - startTime > timeout) {
      throw new Error('Condition not met within timeout');
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
};

/**
 * Delay execution for specified milliseconds
 */
export const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Create a test database connection string
 */
export const getTestDatabaseUrl = (dbName = 'test_db'): string => {
  return process.env['TEST_DATABASE_URL'] || `postgresql://test:test@localhost:5432/${dbName}`;
};

/**
 * Create a test Redis connection string
 */
export const getTestRedisUrl = (): string => {
  return process.env['TEST_REDIS_URL'] || 'redis://localhost:6379';
};
