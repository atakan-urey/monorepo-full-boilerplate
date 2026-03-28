/**
 * Stream helpers -- converts LangGraph stream chunks into SSE events.
 *
 * Provides a unified streaming protocol that frontends can consume
 * via EventSource / fetch+ReadableStream.
 */

import { createLogger } from '../logger';
import type { LangGraphStreamEvent } from './types';

const logger = createLogger('stream-helpers');

/**
 * Convert a raw LangGraph stream chunk into a typed stream event.
 *
 * LangGraph emits tuples of [streamMode, payload]. This function maps
 * each mode to the corresponding event type the frontend expects.
 *
 * @returns Typed event or null for unsupported chunk types.
 */
export function convertStreamChunk(
  chunk: [string, unknown],
): LangGraphStreamEvent | null {
  const [mode, payload] = chunk;

  switch (mode) {
    case 'messages': {
      // payload is [AIMessageChunk, metadata] or AIMessageChunk
      const msgArr = Array.isArray(payload) ? payload : [payload];
      const msg = (msgArr[0] ?? {}) as Record<string, unknown>;
      const content = msg['content'] ?? '';
      // Skip empty content chunks (e.g. final metadata-only chunk)
      if (!content) return null;
      return {
        event: 'content',
        data: { content },
      };
    }

    case 'updates': {
      const update = payload as Record<string, unknown>;

      // Determine if this is a tool call or tool result
      if (update?.['tool_calls'] || update?.['name']) {
        const hasResult = 'content' in (update ?? {});
        return {
          event: hasResult ? 'tool_result' : 'tool_call',
          data: update ?? {},
        };
      }

      // Generic update -- treat as content
      return {
        event: 'content',
        data: update ?? {},
      };
    }

    case 'custom': {
      return {
        event: 'thinking',
        data: (payload as Record<string, unknown>) ?? {},
      };
    }

    default:
      return null;
  }
}

/**
 * Format a LangGraphStreamEvent as an SSE data line.
 */
function toSSE(event: LangGraphStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/** Stream modes requested from LangGraph */
const STREAM_MODES = ['messages', 'updates', 'custom'] as const;

/**
 * Async generator that streams graph execution as SSE-formatted strings.
 *
 * Usage with a web framework:
 * ```typescript
 * const sseStream = streamToSSE(compiledGraph, { messages }, { configurable: { thread_id } });
 * for await (const line of sseStream) {
 *   res.write(line);
 * }
 * ```
 */
export async function* streamToSSE(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  graph: { stream: (input: unknown, config: Record<string, unknown>) => Promise<AsyncIterable<unknown>> | AsyncIterable<unknown> },
  input: unknown,
  config: Record<string, unknown> = {},
): AsyncGenerator<string> {
  try {
    const streamConfig = {
      ...config,
      streamMode: STREAM_MODES as unknown as string[],
    };

    const stream = await graph.stream(input, streamConfig);

    for await (const rawChunk of stream) {
      const chunk = rawChunk as [string, unknown];
      const event = convertStreamChunk(chunk);

      if (event) {
        yield toSSE(event);
      }
    }

    // Signal completion
    yield toSSE({ event: 'done', data: {} });
  } catch (err) {
    logger.error('Stream hatası', { error: err });

    const message =
      err instanceof Error ? err.message : 'Bilinmeyen hata';

    yield toSSE({
      event: 'error',
      data: { message },
    });
  }
}
