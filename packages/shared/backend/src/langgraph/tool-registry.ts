/**
 * Tool registry -- AsyncLocalStorage-based context injection for LangGraph tools.
 *
 * Provides per-invocation context (user id, project id, etc.) to tools
 * without polluting function signatures, plus a ToolNode factory with
 * optional call interceptor for timing / logging.
 */

import { AsyncLocalStorage } from 'node:async_hooks';

import type { StructuredToolInterface } from '@langchain/core/tools';
import { ToolNode } from '@langchain/langgraph/prebuilt';

import { createLogger } from '../logger';
import type { ToolContextData } from './types';

const logger = createLogger('tool-registry');

/** AsyncLocalStorage instance that carries per-invocation tool context */
const toolContextStorage = new AsyncLocalStorage<ToolContextData>();

/**
 * Execute `fn` with the given tool context available via `getToolContext()`.
 */
export function runWithToolContext<T>(
  ctx: ToolContextData,
  fn: () => T | Promise<T>,
): T | Promise<T> {
  return toolContextStorage.run(ctx, fn);
}

/**
 * Retrieve the current tool context.
 * Returns an empty object when called outside `runWithToolContext`.
 */
export function getToolContext(): ToolContextData {
  return toolContextStorage.getStore() ?? {};
}

/**
 * Get a single value from the current tool context.
 */
export function getToolContextValue<T = unknown>(
  key: string,
): T | undefined {
  const store = toolContextStorage.getStore();
  return store ? (store[key] as T | undefined) : undefined;
}

export interface CreateToolNodeOptions {
  /**
   * Optional interceptor called after each tool invocation.
   * Useful for metrics, audit logging, or token tracking.
   */
  onToolCall?: (
    name: string,
    args: Record<string, unknown>,
    durationMs: number,
  ) => void;
}

/**
 * Create a LangGraph ToolNode with optional call interceptor.
 *
 * When `onToolCall` is provided, each tool is wrapped to measure
 * execution duration and report it through the interceptor.
 */
export function createToolNode(
  tools: StructuredToolInterface[],
  options?: CreateToolNodeOptions,
): ToolNode {
  if (!options?.onToolCall) {
    return new ToolNode(tools);
  }

  const { onToolCall } = options;

  const wrappedTools = tools.map((tool) => {
    const original = tool.invoke.bind(tool);

    // Proxy the invoke method to capture timing
    tool.invoke = async (input: unknown, config?: unknown) => {
      const start = Date.now();
      try {
        const result = await original(input, config as any);
        const durationMs = Date.now() - start;
        onToolCall(tool.name, (input as Record<string, unknown>) ?? {}, durationMs);
        return result;
      } catch (err) {
        const durationMs = Date.now() - start;
        logger.error(`Tool hatası: ${tool.name} (${durationMs}ms)`, { error: err });
        onToolCall(tool.name, (input as Record<string, unknown>) ?? {}, durationMs);
        throw err;
      }
    };

    return tool;
  });

  return new ToolNode(wrappedTools);
}
