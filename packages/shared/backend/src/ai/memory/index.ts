/**
 * AI Memory Module
 *
 * Provides conversation history management for AI chat sessions.
 *
 * Implementations:
 * - RedisMemoryService: Production-ready with persistence
 * - BufferMemoryService: Development/testing without Redis
 */

// Interface and types
export {
  type IAIMemory,
  type AISession,
  type AIMemoryConfig,
  type RedisMemoryConfig,
  type BufferMemoryConfig,
  type SessionListOptions,
  type SessionListResult,
  generateSessionId,
  estimateMessageTokens,
  trimMessagesToTokenLimit,
} from './memory.interface';

// Implementations
export { RedisMemoryService } from './redis-memory.service';
export { BufferMemoryService } from './buffer-memory.service';

// Factory function for easy creation
import type { IAIMemory, RedisMemoryConfig, BufferMemoryConfig } from './memory.interface';
import { RedisMemoryService } from './redis-memory.service';
import { BufferMemoryService } from './buffer-memory.service';

export type MemoryServiceConfig =
  | { type: 'redis'; config: RedisMemoryConfig }
  | { type: 'buffer'; config?: BufferMemoryConfig };

/**
 * Create a memory service based on configuration
 */
export function createMemoryService(options: MemoryServiceConfig): IAIMemory {
  switch (options.type) {
    case 'redis':
      return new RedisMemoryService(options.config);
    case 'buffer':
      return new BufferMemoryService(options.config);
    default:
      throw new Error(`Unknown memory type: ${(options as { type: string }).type}`);
  }
}

/**
 * Create memory service based on environment
 * - Production: Redis
 * - Development/Test: Buffer (in-memory)
 */
export function createMemoryServiceAuto(config: {
  redis: RedisMemoryConfig;
  buffer?: BufferMemoryConfig;
}): IAIMemory {
  const isProduction = process.env['NODE_ENV'] === 'production';

  if (isProduction) {
    return new RedisMemoryService(config.redis);
  }

  return new BufferMemoryService(config.buffer);
}
