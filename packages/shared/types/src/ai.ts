/**
 * AI Types
 *
 * Types for AI features: chat, RAG, embeddings, agents, and vector search.
 * Used across backend, frontend, and mobile.
 */

// ============================================
// Chat & Messaging
// ============================================

/**
 * Supported AI providers
 */
export type AIProvider = 'openai' | 'anthropic' | 'gemini' | 'ollama' | 'grok';

/**
 * Message role in a conversation
 */
export type ChatRole = 'user' | 'assistant' | 'system' | 'tool';

/**
 * A single AI chat message
 * Note: Named AIChatMessage to avoid conflict with realtime ChatMessage
 */
export interface AIChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

/**
 * A tool/function call made by the AI
 */
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

/**
 * Result of a tool execution
 */
export interface ToolResult {
  toolCallId: string;
  result: unknown;
  error?: string;
}

/**
 * A chat session containing messages
 */
export interface AIChatSession {
  id: string;
  userId: string;
  title?: string;
  messages: AIChatMessage[];
  context?: RAGContext;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Chat completion request options
 */
export interface ChatCompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stop?: string[];
  stream?: boolean;
  tools?: ToolDefinition[];
}

// ============================================
// RAG (Retrieval-Augmented Generation)
// ============================================

/**
 * Context retrieved from RAG pipeline
 */
export interface RAGContext {
  documents: RetrievedDocument[];
  query: string;
  totalFound: number;
}

/**
 * A document retrieved from vector search
 */
export interface RetrievedDocument {
  id: string;
  content: string;
  metadata?: DocumentMetadata;
  similarity: number;
  source?: string;
}

/**
 * Metadata attached to a document
 */
export interface DocumentMetadata {
  title?: string;
  url?: string;
  source?: string;
  author?: string;
  createdAt?: Date;
  updatedAt?: Date;
  tags?: string[];
  [key: string]: unknown;
}

/**
 * A chunk of text ready for embedding
 */
export interface TextChunk {
  id: string;
  content: string;
  documentId: string;
  chunkIndex: number;
  metadata?: DocumentMetadata;
}

// ============================================
// Embeddings & Vector Store
// ============================================

/**
 * Embedding model configuration
 */
export interface EmbeddingConfig {
  provider: AIProvider;
  model: string;
  dimensions: number;
}

/**
 * Supported embedding models
 */
export type EmbeddingModel =
  | 'text-embedding-3-small'
  | 'text-embedding-3-large'
  | 'text-embedding-ada-002'
  | 'voyage-3'
  | 'voyage-3-lite'
  | 'embed-english-v3.0'
  | 'embed-multilingual-v3.0';

/**
 * A vector with its associated metadata
 */
export interface VectorRecord {
  id: string;
  embedding: number[];
  metadata?: Record<string, unknown>;
  content?: string;
}

/**
 * Options for vector similarity search
 */
export interface VectorSearchOptions {
  topK?: number;
  minSimilarity?: number;
  filter?: Record<string, unknown>;
  includeMetadata?: boolean;
  includeVectors?: boolean;
}

/**
 * Result of a vector similarity search
 */
export interface VectorSearchResult {
  id: string;
  similarity: number;
  metadata?: Record<string, unknown>;
  content?: string;
}

// ============================================
// Agents & Tools
// ============================================

/**
 * Tool/function definition for AI
 */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: ToolParameters;
}

/**
 * JSON Schema-like parameter definition
 */
export interface ToolParameters {
  type: 'object';
  properties: Record<string, ToolParameterProperty>;
  required?: string[];
}

/**
 * A single tool parameter property
 */
export interface ToolParameterProperty {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  enum?: string[];
  items?: ToolParameterProperty;
  default?: unknown;
}

/**
 * Agent configuration
 */
export interface AgentConfig {
  name: string;
  description?: string;
  systemPrompt: string;
  tools: ToolDefinition[];
  model?: string;
  maxIterations?: number;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Agent execution state
 */
export type AgentState =
  | 'idle'
  | 'thinking'
  | 'tool_calling'
  | 'responding'
  | 'completed'
  | 'error';

/**
 * A single step in agent execution
 */
export interface AgentStep {
  id: string;
  type: 'thought' | 'tool_call' | 'tool_result' | 'response';
  content: string;
  toolCall?: ToolCall;
  toolResult?: ToolResult;
  timestamp: Date;
}

/**
 * Agent execution result
 */
export interface AgentResult {
  success: boolean;
  response: string;
  steps: AgentStep[];
  totalTokens?: number;
  executionTimeMs?: number;
  error?: string;
}

// ============================================
// Memory & Session
// ============================================

/**
 * Conversation memory type
 */
export type MemoryType = 'buffer' | 'summary' | 'vector';

/**
 * Memory configuration
 */
export interface MemoryConfig {
  type: MemoryType;
  maxMessages?: number;
  maxTokens?: number;
  summaryThreshold?: number;
}

/**
 * Session state stored in memory
 */
export interface AISessionMemory {
  sessionId: string;
  userId: string;
  messages: AIChatMessage[];
  summary?: string;
  context?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

// ============================================
// Streaming
// ============================================

/**
 * Streaming event types
 */
export type StreamEventType =
  | 'start'
  | 'text'
  | 'tool_call_start'
  | 'tool_call_delta'
  | 'tool_call_end'
  | 'tool_result'
  | 'end'
  | 'error';

/**
 * A streaming event from AI completion
 */
export interface StreamEvent {
  type: StreamEventType;
  content?: string;
  toolCall?: Partial<ToolCall>;
  toolResult?: ToolResult;
  error?: string;
  metadata?: Record<string, unknown>;
}

// ============================================
// API Types
// ============================================

/**
 * Chat API request
 */
export interface AIChatRequest {
  messages: AIChatMessage[];
  sessionId?: string;
  options?: ChatCompletionOptions;
  ragEnabled?: boolean;
  ragQuery?: string;
}

/**
 * Chat API response
 */
export interface AIChatResponse {
  message: AIChatMessage;
  sessionId: string;
  ragContext?: RAGContext;
  usage?: TokenUsage;
}

/**
 * Token usage information
 */
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

/**
 * Embedding API request
 */
export interface EmbeddingRequest {
  input: string | string[];
  model?: EmbeddingModel;
}

/**
 * Embedding API response
 */
export interface EmbeddingResponse {
  embeddings: number[][];
  model: string;
  usage?: TokenUsage;
}
