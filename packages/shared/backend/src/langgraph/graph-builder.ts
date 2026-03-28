/**
 * Graph builder utilities and re-exports from @langchain/langgraph.
 *
 * Projects can import these from the shared package for convenience,
 * or directly from @langchain/langgraph -- both are valid.
 */

import type { BaseCheckpointSaver } from '@langchain/langgraph';
import {
  Annotation,
  END,
  START,
  Send,
  Command,
  interrupt,
  StateGraph,
  messagesStateReducer,
} from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';

// Re-export core graph primitives
export {
  Annotation,
  END,
  START,
  Send,
  Command,
  interrupt,
  StateGraph,
  messagesStateReducer,
  ToolNode,
};

export interface CompileOptions {
  checkpointer?: BaseCheckpointSaver;
}

/**
 * Compile a StateGraph with optional checkpointer.
 *
 * Thin wrapper that keeps graph compilation consistent across projects.
 */
export function compileGraph<S extends Record<string, unknown>>(
  graph: StateGraph<S>,
  options?: CompileOptions,
) {
  const compileOpts: Record<string, unknown> = {};
  if (options?.checkpointer) {
    compileOpts['checkpointer'] = options.checkpointer;
  }
  // StateGraph.compile expects its own option shape
  return (graph as unknown as { compile: (opts: Record<string, unknown>) => unknown }).compile(compileOpts);
}
