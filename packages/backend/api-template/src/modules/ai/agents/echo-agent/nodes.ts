import type { RunnableConfig } from '@langchain/core/runnables';
import { AIMessage } from '@langchain/core/messages';
import { ModelProvider } from '@boilerplate/shared-backend/langgraph';

import type { EchoStateType } from './state';

/**
 * Agent node -- sends accumulated messages to the LLM and returns
 * the response (which may include tool calls).
 */
export async function respond(
  state: EchoStateType,
  config: RunnableConfig,
) {
  const tier =
    (config.configurable as Record<string, string>)?.model_tier ?? 'chat';
  const model = await ModelProvider.get(tier);

  // Bind tools when provided via config
  const tools = (config.configurable as Record<string, unknown>)?.tools;
  const boundModel = tools
    ? model.bindTools(tools as any[])
    : model;

  const response = await boundModel.invoke(state.messages, config);
  return { messages: [response] };
}

/**
 * Conditional edge -- routes to "tools" when the last message contains
 * tool calls, otherwise routes to "end".
 */
export function shouldContinue(state: EchoStateType): string {
  const lastMessage = state.messages[state.messages.length - 1];

  if (
    lastMessage instanceof AIMessage &&
    lastMessage.tool_calls?.length
  ) {
    return 'tools';
  }

  return 'end';
}
