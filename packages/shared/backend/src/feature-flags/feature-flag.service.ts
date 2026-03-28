/**
 * Feature Flag Service
 *
 * Provides feature flag management with Redis caching, percentage rollouts,
 * and user targeting capabilities.
 *
 * @example
 * ```typescript
 * import { FeatureFlagService } from '@boilerplate/shared-backend/feature-flags';
 *
 * const featureFlags = new FeatureFlagService(redisClient);
 *
 * // Check if feature is enabled
 * const isEnabled = await featureFlags.isEnabled('new-checkout', { userId: 'user123' });
 *
 * // Enable feature for percentage of users
 * await featureFlags.create({
 *   key: 'new-checkout',
 *   enabled: true,
 *   rolloutPercentage: 25,
 * });
 * ```
 */

import type { Redis } from 'ioredis';

// ============================================
// Types
// ============================================

/**
 * User context for feature flag evaluation
 */
export interface FeatureFlagContext {
  userId?: string;
  email?: string;
  role?: string;
  attributes?: Record<string, string | number | boolean>;
  environment?: string;
}

/**
 * Targeting rule for feature flags
 */
export interface TargetingRule {
  /** Rule identifier */
  id: string;
  /** Attribute to check */
  attribute: string;
  /** Comparison operator */
  operator: 'eq' | 'neq' | 'contains' | 'in' | 'gt' | 'lt' | 'gte' | 'lte' | 'regex';
  /** Value to compare against */
  value: string | number | boolean | string[];
  /** Whether the rule is enabled */
  enabled: boolean;
}

/**
 * Feature flag definition
 */
export interface FeatureFlag {
  /** Unique key for the feature flag */
  key: string;
  /** Display name */
  name: string;
  /** Description of the feature */
  description?: string;
  /** Whether the flag is globally enabled */
  enabled: boolean;
  /** Percentage of users to enable for (0-100) */
  rolloutPercentage: number;
  /** Targeting rules for specific users */
  targetingRules: TargetingRule[];
  /** List of user IDs that should always have the feature enabled */
  allowlist: string[];
  /** List of user IDs that should always have the feature disabled */
  blocklist: string[];
  /** Environments where the flag is enabled */
  environments: string[];
  /** Creation timestamp */
  createdAt: string;
  /** Last update timestamp */
  updatedAt: string;
  /** Metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Input for creating a feature flag
 */
export interface CreateFeatureFlagInput {
  key: string;
  name?: string;
  description?: string;
  enabled?: boolean;
  rolloutPercentage?: number;
  targetingRules?: TargetingRule[];
  allowlist?: string[];
  blocklist?: string[];
  environments?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Input for updating a feature flag
 */
export interface UpdateFeatureFlagInput {
  name?: string;
  description?: string;
  enabled?: boolean;
  rolloutPercentage?: number;
  targetingRules?: TargetingRule[];
  allowlist?: string[];
  blocklist?: string[];
  environments?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Feature flag service configuration
 */
export interface FeatureFlagServiceConfig {
  /** Redis key prefix */
  keyPrefix?: string;
  /** Default environment */
  defaultEnvironment?: string;
  /** Cache TTL in seconds (0 = no cache) */
  cacheTtl?: number;
}

// ============================================
// Service Implementation
// ============================================

/**
 * Feature Flag Service
 */
export class FeatureFlagService {
  private readonly keyPrefix: string;
  private readonly defaultEnvironment: string;
  private readonly cacheTtl: number;
  private readonly memoryCache: Map<string, { flag: FeatureFlag; expiresAt: number }> = new Map();

  constructor(
    private readonly redis: Redis,
    config: FeatureFlagServiceConfig = {},
  ) {
    this.keyPrefix = config.keyPrefix || 'feature_flags';
    this.defaultEnvironment = config.defaultEnvironment || 'production';
    this.cacheTtl = config.cacheTtl ?? 60; // 60 seconds default
  }

  /**
   * Get Redis key for a feature flag
   */
  private getKey(flagKey: string): string {
    return `${this.keyPrefix}:${flagKey}`;
  }

  /**
   * Get all feature flag keys pattern
   */
  private getPattern(): string {
    return `${this.keyPrefix}:*`;
  }

  /**
   * Generate a consistent hash for user-based percentage rollout
   */
  private hashUserId(userId: string, flagKey: string): number {
    // Simple hash function for consistent user bucketing
    const combined = `${flagKey}:${userId}`;
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash) % 100;
  }

  /**
   * Evaluate a targeting rule
   */
  private evaluateRule(rule: TargetingRule, context: FeatureFlagContext): boolean {
    if (!rule.enabled) return false;

    // Get the attribute value from context
    let attributeValue: unknown;
    if (rule.attribute === 'userId') {
      attributeValue = context.userId;
    } else if (rule.attribute === 'email') {
      attributeValue = context.email;
    } else if (rule.attribute === 'role') {
      attributeValue = context.role;
    } else if (context.attributes) {
      attributeValue = context.attributes[rule.attribute];
    }

    if (attributeValue === undefined) return false;

    // Evaluate based on operator
    switch (rule.operator) {
      case 'eq':
        return attributeValue === rule.value;
      case 'neq':
        return attributeValue !== rule.value;
      case 'contains':
        return String(attributeValue).includes(String(rule.value));
      case 'in':
        return Array.isArray(rule.value) && rule.value.includes(String(attributeValue));
      case 'gt':
        return Number(attributeValue) > Number(rule.value);
      case 'lt':
        return Number(attributeValue) < Number(rule.value);
      case 'gte':
        return Number(attributeValue) >= Number(rule.value);
      case 'lte':
        return Number(attributeValue) <= Number(rule.value);
      case 'regex':
        try {
          return new RegExp(String(rule.value)).test(String(attributeValue));
        } catch {
          return false;
        }
      default:
        return false;
    }
  }

  /**
   * Check if a feature flag is enabled for a given context
   */
  async isEnabled(key: string, context: FeatureFlagContext = {}): Promise<boolean> {
    const flag = await this.get(key);

    if (!flag) {
      return false;
    }

    // Check if globally disabled
    if (!flag.enabled) {
      return false;
    }

    // Check environment
    const currentEnv = context.environment || this.defaultEnvironment;
    if (flag.environments.length > 0 && !flag.environments.includes(currentEnv)) {
      return false;
    }

    // Check blocklist
    if (context.userId && flag.blocklist.includes(context.userId)) {
      return false;
    }

    // Check allowlist
    if (context.userId && flag.allowlist.includes(context.userId)) {
      return true;
    }

    // Check targeting rules (any matching rule enables the feature)
    for (const rule of flag.targetingRules) {
      if (this.evaluateRule(rule, context)) {
        return true;
      }
    }

    // Check percentage rollout
    if (flag.rolloutPercentage > 0 && context.userId) {
      const bucket = this.hashUserId(context.userId, key);
      return bucket < flag.rolloutPercentage;
    }

    // If rolloutPercentage is 100, always enabled
    if (flag.rolloutPercentage >= 100) {
      return true;
    }

    // Default: disabled
    return false;
  }

  /**
   * Get a feature flag by key
   */
  async get(key: string): Promise<FeatureFlag | null> {
    // Check memory cache first
    const cached = this.memoryCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.flag;
    }

    // Get from Redis
    const data = await this.redis.get(this.getKey(key));
    if (!data) {
      return null;
    }

    try {
      const flag = JSON.parse(data) as FeatureFlag;

      // Update memory cache
      if (this.cacheTtl > 0) {
        this.memoryCache.set(key, {
          flag,
          expiresAt: Date.now() + this.cacheTtl * 1000,
        });
      }

      return flag;
    } catch {
      return null;
    }
  }

  /**
   * Get all feature flags
   */
  async getAll(): Promise<FeatureFlag[]> {
    const keys = await this.redis.keys(this.getPattern());
    if (keys.length === 0) {
      return [];
    }

    const values = await this.redis.mget(keys);
    const flags: FeatureFlag[] = [];

    for (const value of values) {
      if (value) {
        try {
          flags.push(JSON.parse(value) as FeatureFlag);
        } catch {
          // Skip invalid entries
        }
      }
    }

    return flags.sort((a, b) => a.key.localeCompare(b.key));
  }

  /**
   * Create a new feature flag
   */
  async create(input: CreateFeatureFlagInput): Promise<FeatureFlag> {
    const existing = await this.get(input.key);
    if (existing) {
      throw new Error(`Feature flag '${input.key}' already exists`);
    }

    const now = new Date().toISOString();
    const flag: FeatureFlag = {
      key: input.key,
      name: input.name || input.key,
      enabled: input.enabled ?? false,
      rolloutPercentage: input.rolloutPercentage ?? 0,
      targetingRules: input.targetingRules || [],
      allowlist: input.allowlist || [],
      blocklist: input.blocklist || [],
      environments: input.environments || [],
      createdAt: now,
      updatedAt: now,
    };

    // Only set optional fields if they are defined
    if (input.description !== undefined) {
      flag.description = input.description;
    }
    if (input.metadata !== undefined) {
      flag.metadata = input.metadata;
    }

    await this.redis.set(this.getKey(input.key), JSON.stringify(flag));
    this.memoryCache.delete(input.key);

    return flag;
  }

  /**
   * Update a feature flag
   */
  async update(key: string, input: UpdateFeatureFlagInput): Promise<FeatureFlag> {
    const existing = await this.get(key);
    if (!existing) {
      throw new Error(`Feature flag '${key}' not found`);
    }

    const flag: FeatureFlag = {
      ...existing,
      ...input,
      key, // Key cannot be changed
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    await this.redis.set(this.getKey(key), JSON.stringify(flag));
    this.memoryCache.delete(key);

    return flag;
  }

  /**
   * Delete a feature flag
   */
  async delete(key: string): Promise<boolean> {
    const result = await this.redis.del(this.getKey(key));
    this.memoryCache.delete(key);
    return result > 0;
  }

  /**
   * Enable a feature flag
   */
  async enable(key: string): Promise<FeatureFlag> {
    return this.update(key, { enabled: true });
  }

  /**
   * Disable a feature flag
   */
  async disable(key: string): Promise<FeatureFlag> {
    return this.update(key, { enabled: false });
  }

  /**
   * Set rollout percentage
   */
  async setRolloutPercentage(key: string, percentage: number): Promise<FeatureFlag> {
    if (percentage < 0 || percentage > 100) {
      throw new Error('Percentage must be between 0 and 100');
    }
    return this.update(key, { rolloutPercentage: percentage });
  }

  /**
   * Add user to allowlist
   */
  async addToAllowlist(key: string, userId: string): Promise<FeatureFlag> {
    const flag = await this.get(key);
    if (!flag) {
      throw new Error(`Feature flag '${key}' not found`);
    }

    if (!flag.allowlist.includes(userId)) {
      flag.allowlist.push(userId);
      return this.update(key, { allowlist: flag.allowlist });
    }

    return flag;
  }

  /**
   * Remove user from allowlist
   */
  async removeFromAllowlist(key: string, userId: string): Promise<FeatureFlag> {
    const flag = await this.get(key);
    if (!flag) {
      throw new Error(`Feature flag '${key}' not found`);
    }

    const index = flag.allowlist.indexOf(userId);
    if (index > -1) {
      flag.allowlist.splice(index, 1);
      return this.update(key, { allowlist: flag.allowlist });
    }

    return flag;
  }

  /**
   * Add user to blocklist
   */
  async addToBlocklist(key: string, userId: string): Promise<FeatureFlag> {
    const flag = await this.get(key);
    if (!flag) {
      throw new Error(`Feature flag '${key}' not found`);
    }

    if (!flag.blocklist.includes(userId)) {
      flag.blocklist.push(userId);
      return this.update(key, { blocklist: flag.blocklist });
    }

    return flag;
  }

  /**
   * Remove user from blocklist
   */
  async removeFromBlocklist(key: string, userId: string): Promise<FeatureFlag> {
    const flag = await this.get(key);
    if (!flag) {
      throw new Error(`Feature flag '${key}' not found`);
    }

    const index = flag.blocklist.indexOf(userId);
    if (index > -1) {
      flag.blocklist.splice(index, 1);
      return this.update(key, { blocklist: flag.blocklist });
    }

    return flag;
  }

  /**
   * Clear memory cache
   */
  clearCache(): void {
    this.memoryCache.clear();
  }

  /**
   * Get all enabled flags for a context (useful for client SDKs)
   */
  async getEnabledFlags(context: FeatureFlagContext = {}): Promise<string[]> {
    const allFlags = await this.getAll();
    const enabled: string[] = [];

    for (const flag of allFlags) {
      // Use temporary flag evaluation without full get()
      const isOn = await this.isEnabled(flag.key, context);
      if (isOn) {
        enabled.push(flag.key);
      }
    }

    return enabled;
  }
}

/**
 * Create a feature flag service instance
 */
export function createFeatureFlagService(
  redis: Redis,
  config?: FeatureFlagServiceConfig,
): FeatureFlagService {
  return new FeatureFlagService(redis, config);
}
