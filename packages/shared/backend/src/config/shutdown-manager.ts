import { createLogger } from '../logger';

const logger = createLogger('shutdown-manager');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ShutdownHandler {
  name: string;
  /** Lower priority runs first during shutdown sequence */
  priority: number;
  handler: () => Promise<void>;
}

export interface ShutdownManagerConfig {
  /** Timeout in milliseconds before forcing exit. Default: 30000 */
  timeoutMs?: number;
}

// ---------------------------------------------------------------------------
// Priority Constants
// ---------------------------------------------------------------------------

export const SHUTDOWN_PRIORITIES = {
  HTTP_SERVER: 0,
  WEBSOCKET: 10,
  JOB_SCHEDULER: 20,
  JOB_WORKERS: 30,
  JOB_QUEUES: 40,
  EXTERNAL_SERVICES: 50,
  DATABASE: 60,
  REDIS: 70,
} as const;

// ---------------------------------------------------------------------------
// ShutdownManager (Singleton)
// ---------------------------------------------------------------------------

/**
 * Manages graceful shutdown of all registered services in priority order.
 *
 * Designed for multi-instance deployments where a coordinated, deterministic
 * shutdown sequence is critical. HTTP server stops accepting connections first,
 * then background workers drain, external services disconnect, and finally
 * database and cache connections close.
 *
 * @example
 * ```typescript
 * const manager = ShutdownManager.getInstance({ timeoutMs: 30000 });
 *
 * manager.register({
 *   name: 'http-server',
 *   priority: SHUTDOWN_PRIORITIES.HTTP_SERVER,
 *   handler: async () => {
 *     await new Promise<void>((resolve) => server.close(() => resolve()));
 *   },
 * });
 *
 * manager.register({
 *   name: 'database',
 *   priority: SHUTDOWN_PRIORITIES.DATABASE,
 *   handler: () => dataSource.destroy(),
 * });
 *
 * manager.attachSignalHandlers();
 * ```
 */
export class ShutdownManager {
  private static instance: ShutdownManager | null = null;

  private readonly handlers: ShutdownHandler[] = [];
  private readonly timeoutMs: number;
  private shuttingDown = false;
  private signalHandlersAttached = false;

  private constructor(config?: ShutdownManagerConfig) {
    this.timeoutMs = config?.timeoutMs ?? 30_000;
  }

  /**
   * Get or create the singleton instance.
   * Config is only applied on first call (instance creation).
   */
  static getInstance(config?: ShutdownManagerConfig): ShutdownManager {
    if (!ShutdownManager.instance) {
      ShutdownManager.instance = new ShutdownManager(config);
    } else if (config) {
      logger.warn('ShutdownManager already initialized, config ignored');
    }
    return ShutdownManager.instance;
  }

  /**
   * Register a shutdown handler. Handlers execute in ascending priority order.
   */
  register(handler: ShutdownHandler): void {
    const existingIndex = this.handlers.findIndex((h) => h.name === handler.name);
    if (existingIndex !== -1) {
      logger.warn(`Shutdown handler "${handler.name}" already registered, replacing`);
      this.handlers.splice(existingIndex, 1);
    }
    this.handlers.push(handler);
    logger.info(`Shutdown handler registered: ${handler.name}`);
  }

  /**
   * Unregister a shutdown handler by name.
   */
  unregister(name: string): void {
    const index = this.handlers.findIndex((h) => h.name === name);
    if (index !== -1) {
      this.handlers.splice(index, 1);
      logger.info(`Shutdown handler unregistered: ${name}`);
    }
  }

  /**
   * Execute all registered shutdown handlers in priority order.
   * Guards against double-invocation. Forces exit after timeout.
   */
  async shutdown(signal: string): Promise<void> {
    if (this.shuttingDown) {
      return;
    }
    this.shuttingDown = true;

    logger.info(`${signal} received, starting graceful shutdown...`);

    const sorted = [...this.handlers].sort((a, b) => a.priority - b.priority);

    const shutdownPromise = async (): Promise<void> => {
      for (const handler of sorted) {
        try {
          logger.info(`Shutting down: ${handler.name} (priority ${handler.priority})`);
          await handler.handler();
          logger.info(`Shutdown complete: ${handler.name}`);
        } catch (error) {
          logger.error(`Shutdown error in ${handler.name}:`, error);
        }
      }
    };

    try {
      await Promise.race([
        shutdownPromise(),
        new Promise<void>((_resolve, reject) =>
          setTimeout(() => reject(new Error('Shutdown timeout')), this.timeoutMs),
        ),
      ]);
      logger.info('Graceful shutdown complete');
      process.exit(0);
    } catch {
      logger.error(`Shutdown timeout exceeded (${this.timeoutMs}ms), forcing exit`);
      process.exit(1);
    }
  }

  /**
   * Attach SIGTERM and SIGINT handlers to trigger graceful shutdown.
   */
  attachSignalHandlers(): void {
    if (this.signalHandlersAttached) {
      logger.warn('Signal handlers already attached, skipping');
      return;
    }
    this.signalHandlersAttached = true;
    process.on('SIGTERM', () => this.shutdown('SIGTERM'));
    process.on('SIGINT', () => this.shutdown('SIGINT'));
  }

  /**
   * Reset the singleton instance. Intended for testing only.
   */
  static reset(): void {
    ShutdownManager.instance = null;
  }
}
