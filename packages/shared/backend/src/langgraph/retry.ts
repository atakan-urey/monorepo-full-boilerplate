/**
 * Retry policy presets compatible with LangGraph RetryPolicy.
 *
 * LangGraph.js uses { maxAttemptNumber, initialInterval, backoffFactor, maxInterval }
 * for its retry configuration on graph nodes.
 *
 * @see https://langchain-ai.github.io/langgraphjs/
 */

export interface RetryPolicy {
  /** Maximum number of retry attempts (including the first try) */
  maxAttemptNumber: number;
  /** Initial wait in milliseconds before the first retry */
  initialInterval: number;
  /** Multiplier applied to the interval after each retry */
  backoffFactor: number;
  /** Maximum wait in milliseconds between retries */
  maxInterval: number;
}

/** Retry preset for LLM calls -- tolerates transient API errors */
export const LLM_RETRY: RetryPolicy = {
  maxAttemptNumber: 3,
  initialInterval: 2000,
  backoffFactor: 2,
  maxInterval: 30_000,
};

/** Retry preset for external API calls -- faster fail */
export const API_RETRY: RetryPolicy = {
  maxAttemptNumber: 2,
  initialInterval: 1000,
  backoffFactor: 2,
  maxInterval: 10_000,
};
