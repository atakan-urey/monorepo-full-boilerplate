/**
 * LangGraph shared type definitions.
 *
 * Provider identifiers, tier configuration, stream event protocol,
 * and tool context storage types used across the LangGraph module.
 */

/** Supported LLM provider identifiers */
export type LLMProvider = 'gemini' | 'anthropic' | 'openai';

/** Tier configuration mapping a provider to a specific model */
export interface TierConfig {
  provider: LLMProvider;
  model: string;
}

/**
 * Unified stream event emitted by LangGraph graph execution.
 * Frontend consumers use this protocol for real-time UI updates.
 */
export interface LangGraphStreamEvent {
  event:
    | 'content'
    | 'tool_call'
    | 'tool_result'
    | 'thinking'
    | 'done'
    | 'error';
  data: Record<string, unknown>;
}

/** Arbitrary key-value context injected into tool execution scope */
export interface ToolContextData {
  [key: string]: unknown;
}
