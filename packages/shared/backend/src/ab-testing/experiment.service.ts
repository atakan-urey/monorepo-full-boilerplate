/**
 * Experiment Service
 *
 * Manages A/B test experiments with Redis storage.
 *
 * @example
 * ```typescript
 * import { ExperimentService } from '@boilerplate/shared-backend/ab-testing';
 *
 * const experiments = new ExperimentService(redisClient);
 *
 * // Create an experiment
 * await experiments.create({
 *   key: 'new-checkout-flow',
 *   name: 'New Checkout Flow Test',
 *   variants: [
 *     { name: 'control', weight: 50, isControl: true },
 *     { name: 'variant-a', weight: 50 },
 *   ],
 *   goals: [
 *     { name: 'purchase_completed', type: 'conversion', eventName: 'purchase', isPrimary: true },
 *   ],
 * });
 *
 * // Start experiment
 * await experiments.start('new-checkout-flow');
 * ```
 */

import type { Redis } from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import type {
  Experiment,
  ExperimentStatus,
  ExperimentVariant,
  ExperimentTargetingRule,
  ExperimentGoal,
  CreateExperimentInput,
  UpdateExperimentInput,
  ABTestingServiceConfig,
} from '@boilerplate/types';

// ============================================
// Service Implementation
// ============================================

/**
 * Experiment Service
 */
export class ExperimentService {
  private readonly keyPrefix: string;
  private readonly cacheTtl: number;
  private readonly memoryCache: Map<string, { experiment: Experiment; expiresAt: number }> =
    new Map();

  constructor(
    private readonly redis: Redis,
    config: ABTestingServiceConfig = {},
  ) {
    this.keyPrefix = config.keyPrefix || 'experiments';
    this.cacheTtl = config.cacheTtl ?? 60;
  }

  /**
   * Get Redis key for an experiment
   */
  private getKey(experimentKey: string): string {
    return `${this.keyPrefix}:${experimentKey}`;
  }

  /**
   * Get all experiment keys pattern
   */
  private getPattern(): string {
    return `${this.keyPrefix}:*`;
  }

  /**
   * Validate variant weights sum to 100
   */
  private validateVariantWeights(variants: ExperimentVariant[]): void {
    const totalWeight = variants.reduce((sum, v) => sum + v.weight, 0);
    if (totalWeight !== 100) {
      throw new Error(`Variant weights must sum to 100, got ${totalWeight}`);
    }
  }

  /**
   * Ensure at least one control variant
   */
  private ensureControlVariant(variants: ExperimentVariant[]): ExperimentVariant[] {
    const hasControl = variants.some((v) => v.isControl);
    const firstVariant = variants[0];
    if (!hasControl && firstVariant) {
      firstVariant.isControl = true;
    }
    return variants;
  }

  /**
   * Get an experiment by key
   */
  async get(key: string): Promise<Experiment | null> {
    // Check memory cache first
    const cached = this.memoryCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.experiment;
    }

    // Get from Redis
    const data = await this.redis.get(this.getKey(key));
    if (!data) {
      return null;
    }

    try {
      const experiment = JSON.parse(data) as Experiment;

      // Update memory cache
      if (this.cacheTtl > 0) {
        this.memoryCache.set(key, {
          experiment,
          expiresAt: Date.now() + this.cacheTtl * 1000,
        });
      }

      return experiment;
    } catch {
      return null;
    }
  }

  /**
   * Get all experiments
   */
  async getAll(): Promise<Experiment[]> {
    const keys = await this.redis.keys(this.getPattern());
    if (keys.length === 0) {
      return [];
    }

    const values = await this.redis.mget(keys);
    const experiments: Experiment[] = [];

    for (const value of values) {
      if (value) {
        try {
          experiments.push(JSON.parse(value) as Experiment);
        } catch {
          // Skip invalid entries
        }
      }
    }

    return experiments.sort((a, b) => a.key.localeCompare(b.key));
  }

  /**
   * Get experiments by status
   */
  async getByStatus(status: ExperimentStatus): Promise<Experiment[]> {
    const all = await this.getAll();
    return all.filter((e) => e.status === status);
  }

  /**
   * Get running experiments
   */
  async getRunning(): Promise<Experiment[]> {
    return this.getByStatus('running');
  }

  /**
   * Create a new experiment
   */
  async create(input: CreateExperimentInput): Promise<Experiment> {
    const existing = await this.get(input.key);
    if (existing) {
      throw new Error(`Experiment '${input.key}' already exists`);
    }

    // Validate and prepare variants
    const variants: ExperimentVariant[] = input.variants.map((v) => ({
      ...v,
      id: uuidv4(),
    }));
    this.validateVariantWeights(variants);
    this.ensureControlVariant(variants);

    // Prepare targeting rules
    const targetingRules: ExperimentTargetingRule[] = (input.targetingRules || []).map((r) => ({
      ...r,
      id: uuidv4(),
    }));

    // Prepare goals
    const goals: ExperimentGoal[] = (input.goals || []).map((g) => ({
      ...g,
      id: uuidv4(),
    }));

    const now = new Date().toISOString();
    // Use conditional spreading for optional properties to satisfy exactOptionalPropertyTypes
    const experiment: Experiment = {
      id: uuidv4(),
      key: input.key,
      name: input.name,
      ...(input.description !== undefined && { description: input.description }),
      status: 'draft',
      variants,
      targetingRules,
      goals,
      trafficAllocation: input.trafficAllocation ?? 100,
      allowlist: [],
      blocklist: [],
      environments: input.environments || [],
      ...(input.featureFlagKey !== undefined && { featureFlagKey: input.featureFlagKey }),
      ...(input.startDate !== undefined && { startDate: input.startDate }),
      ...(input.endDate !== undefined && { endDate: input.endDate }),
      createdAt: now,
      updatedAt: now,
      ...(input.metadata !== undefined && { metadata: input.metadata }),
    };

    await this.redis.set(this.getKey(input.key), JSON.stringify(experiment));
    this.memoryCache.delete(input.key);

    return experiment;
  }

  /**
   * Update an experiment
   */
  async update(key: string, input: UpdateExperimentInput): Promise<Experiment> {
    const existing = await this.get(key);
    if (!existing) {
      throw new Error(`Experiment '${key}' not found`);
    }

    // Validate variant weights if updating variants
    if (input.variants) {
      this.validateVariantWeights(input.variants);
      this.ensureControlVariant(input.variants);
    }

    const experiment: Experiment = {
      ...existing,
      ...input,
      id: existing.id,
      key, // Key cannot be changed
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    await this.redis.set(this.getKey(key), JSON.stringify(experiment));
    this.memoryCache.delete(key);

    return experiment;
  }

  /**
   * Delete an experiment
   */
  async delete(key: string): Promise<boolean> {
    const result = await this.redis.del(this.getKey(key));
    this.memoryCache.delete(key);
    return result > 0;
  }

  /**
   * Start an experiment
   */
  async start(key: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    if (experiment.status === 'running') {
      return experiment;
    }

    if (experiment.status === 'completed' || experiment.status === 'archived') {
      throw new Error(`Cannot start ${experiment.status} experiment`);
    }

    return this.update(key, {
      status: 'running',
      startDate: experiment.startDate || new Date().toISOString(),
    });
  }

  /**
   * Pause an experiment
   */
  async pause(key: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    if (experiment.status !== 'running') {
      throw new Error(`Cannot pause experiment with status '${experiment.status}'`);
    }

    return this.update(key, { status: 'paused' });
  }

  /**
   * Resume a paused experiment
   */
  async resume(key: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    if (experiment.status !== 'paused') {
      throw new Error(`Cannot resume experiment with status '${experiment.status}'`);
    }

    return this.update(key, { status: 'running' });
  }

  /**
   * Complete an experiment
   */
  async complete(key: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    return this.update(key, {
      status: 'completed',
      endDate: new Date().toISOString(),
    });
  }

  /**
   * Archive an experiment
   */
  async archive(key: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    if (experiment.status === 'running') {
      throw new Error('Cannot archive a running experiment. Stop it first.');
    }

    return this.update(key, { status: 'archived' });
  }

  /**
   * Add variant to experiment
   */
  async addVariant(key: string, variant: Omit<ExperimentVariant, 'id'>): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    const newVariant: ExperimentVariant = {
      ...variant,
      id: uuidv4(),
    };

    const variants = [...experiment.variants, newVariant];
    this.validateVariantWeights(variants);

    return this.update(key, { variants });
  }

  /**
   * Remove variant from experiment
   */
  async removeVariant(key: string, variantId: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    const variants = experiment.variants.filter((v) => v.id !== variantId);
    if (variants.length < 2) {
      throw new Error('Experiment must have at least 2 variants');
    }

    this.validateVariantWeights(variants);
    this.ensureControlVariant(variants);

    return this.update(key, { variants });
  }

  /**
   * Add goal to experiment
   */
  async addGoal(key: string, goal: Omit<ExperimentGoal, 'id'>): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    const newGoal: ExperimentGoal = {
      ...goal,
      id: uuidv4(),
    };

    return this.update(key, { goals: [...experiment.goals, newGoal] });
  }

  /**
   * Remove goal from experiment
   */
  async removeGoal(key: string, goalId: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    const goals = experiment.goals.filter((g) => g.id !== goalId);
    return this.update(key, { goals });
  }

  /**
   * Add user to allowlist
   */
  async addToAllowlist(key: string, userId: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    if (!experiment.allowlist.includes(userId)) {
      return this.update(key, { allowlist: [...experiment.allowlist, userId] });
    }

    return experiment;
  }

  /**
   * Remove user from allowlist
   */
  async removeFromAllowlist(key: string, userId: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    const allowlist = experiment.allowlist.filter((id) => id !== userId);
    return this.update(key, { allowlist });
  }

  /**
   * Add user to blocklist
   */
  async addToBlocklist(key: string, userId: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    if (!experiment.blocklist.includes(userId)) {
      return this.update(key, { blocklist: [...experiment.blocklist, userId] });
    }

    return experiment;
  }

  /**
   * Remove user from blocklist
   */
  async removeFromBlocklist(key: string, userId: string): Promise<Experiment> {
    const experiment = await this.get(key);
    if (!experiment) {
      throw new Error(`Experiment '${key}' not found`);
    }

    const blocklist = experiment.blocklist.filter((id) => id !== userId);
    return this.update(key, { blocklist });
  }

  /**
   * Set traffic allocation
   */
  async setTrafficAllocation(key: string, percentage: number): Promise<Experiment> {
    if (percentage < 0 || percentage > 100) {
      throw new Error('Traffic allocation must be between 0 and 100');
    }
    return this.update(key, { trafficAllocation: percentage });
  }

  /**
   * Clear memory cache
   */
  clearCache(): void {
    this.memoryCache.clear();
  }
}

/**
 * Create experiment service instance
 */
export function createExperimentService(
  redis: Redis,
  config?: ABTestingServiceConfig,
): ExperimentService {
  return new ExperimentService(redis, config);
}
