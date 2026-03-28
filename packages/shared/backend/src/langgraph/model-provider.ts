/**
 * ModelProvider -- singleton factory for LangChain chat model instances.
 *
 * Uses dynamic imports so that @langchain/google-genai, @langchain/anthropic,
 * and @langchain/openai remain optional peer dependencies.
 *
 * Default tiers:
 *   chat   -> gemini / gemini-3-flash-preview
 *   worker -> gemini / gemini-3-flash-preview
 *   guru   -> gemini / gemini-3.1-pro-preview
 *   embedding -> gemini / models/gemini-embedding-001
 */

import { createLogger } from '../logger';
import type { LLMProvider, TierConfig } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ChatModel = any;

const logger = createLogger('model-provider');

/** Environment variable names per provider */
const ENV_KEYS: Record<LLMProvider, string> = {
  gemini: 'GOOGLE_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
};

/**
 * Central model factory with tier-based defaults and instance caching.
 *
 * Usage:
 *   const chatModel = await ModelProvider.get('chat');
 *   const adhoc     = await ModelProvider.get('anthropic:claude-sonnet-4-6');
 */
export class ModelProvider {
  /** Default tier -> provider/model mapping */
  private static _tiers = new Map<string, TierConfig>([
    ['chat', { provider: 'gemini', model: 'gemini-3-flash-preview' }],
    ['worker', { provider: 'gemini', model: 'gemini-3-flash-preview' }],
    ['guru', { provider: 'gemini', model: 'gemini-3.1-pro-preview' }],
    ['embedding', { provider: 'gemini', model: 'models/gemini-embedding-001' }],
  ]);

  /** Cached model instances keyed by "provider:model" */
  private static _instances = new Map<string, ChatModel>();

  /** Optional custom API key resolver */
  private static _apiKeyResolver:
    | ((provider: string) => string)
    | undefined;

  // ------------------------------------------------------------------
  // Public API
  // ------------------------------------------------------------------

  /**
   * Get (or create) a chat model instance.
   *
   * @param tier - Named tier ("chat", "worker", "guru") or ad-hoc
   *               format "provider:model" (e.g. "anthropic:claude-sonnet-4-6").
   */
  static async get(tier: string): Promise<ChatModel> {
    let provider: LLMProvider;
    let model: string;

    if (tier.includes(':')) {
      const [p, ...rest] = tier.split(':');
      provider = p as LLMProvider;
      model = rest.join(':');
    } else {
      const config = this._tiers.get(tier);
      if (!config) {
        throw new Error(
          `Bilinmeyen model tier: "${tier}". ` +
            `Mevcut tier'lar: ${[...this._tiers.keys()].join(', ')}`,
        );
      }
      provider = config.provider;
      model = config.model;
    }

    const cacheKey = `${provider}:${model}`;

    const cached = this._instances.get(cacheKey);
    if (cached) return cached;

    const instance = await this._create(provider, model);
    this._instances.set(cacheKey, instance);
    logger.info(`Model oluşturuldu: ${cacheKey}`);
    return instance;
  }

  /** Add or update a named tier configuration */
  static setTier(name: string, config: TierConfig): void {
    this._tiers.set(name, config);
    logger.info(`Tier güncellendi: ${name} -> ${config.provider}/${config.model}`);
  }

  /** Override the default environment-variable-based API key lookup */
  static setApiKeyResolver(fn: (provider: string) => string): void {
    this._apiKeyResolver = fn;
  }

  /** Clear cached model instances (useful in tests) */
  static clearCache(): void {
    this._instances.clear();
  }

  // ------------------------------------------------------------------
  // Internal
  // ------------------------------------------------------------------

  /** Resolve API key for a given provider */
  private static _resolveApiKey(provider: LLMProvider): string {
    if (this._apiKeyResolver) {
      return this._apiKeyResolver(provider);
    }

    const envKey = ENV_KEYS[provider];
    const value = process.env[envKey];
    if (!value) {
      throw new Error(
        `API anahtarı bulunamadı: ${envKey} ortam değişkeni tanımlı değil.`,
      );
    }
    return value;
  }

  /** Instantiate a provider-specific chat model via dynamic import */
  private static async _create(
    provider: LLMProvider,
    model: string,
  ): Promise<ChatModel> {
    const apiKey = this._resolveApiKey(provider);

    switch (provider) {
      case 'gemini': {
        const { ChatGoogleGenerativeAI } = await import(
          '@langchain/google-genai'
        );
        return new ChatGoogleGenerativeAI({ model, apiKey });
      }

      case 'anthropic': {
        const { ChatAnthropic } = await import('@langchain/anthropic');
        return new ChatAnthropic({ model, anthropicApiKey: apiKey });
      }

      case 'openai': {
        const { ChatOpenAI } = await import('@langchain/openai');
        return new ChatOpenAI({ model, openAIApiKey: apiKey });
      }

      default: {
        const _exhaustive: never = provider;
        throw new Error(`Desteklenmeyen provider: ${_exhaustive}`);
      }
    }
  }
}
