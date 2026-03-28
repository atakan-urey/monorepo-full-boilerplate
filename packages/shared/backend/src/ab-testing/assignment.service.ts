/**
 * Assignment Service
 *
 * Handles consistent variant assignment for A/B experiments using murmurhash.
 *
 * @example
 * ```typescript
 * import { AssignmentService } from '@boilerplate/shared-backend/ab-testing';
 *
 * const assignments = new AssignmentService(experimentService);
 *
 * // Get variant assignment
 * const assignment = await assignments.getAssignment('new-checkout-flow', {
 *   userId: 'user123',
 *   role: 'premium',
 * });
 *
 * if (assignment.inExperiment) {
 *   console.log(`User assigned to: ${assignment.variant.name}`);
 * }
 * ```
 */

import type { Redis } from 'ioredis';
import type {
  Experiment,
  ExperimentVariant,
  ExperimentContext,
  ExperimentAssignment,
  ExperimentTargetingRule,
  ABTestingServiceConfig,
} from '@boilerplate/types';
import type { ExperimentService } from './experiment.service';

// ============================================
// MurmurHash3 Implementation
// ============================================

/**
 * MurmurHash3 (32-bit) implementation
 * Used for consistent user bucketing
 */
function murmurhash3(key: string, seed: number = 0): number {
  let h1 = seed;
  const c1 = 0xcc9e2d51;
  const c2 = 0x1b873593;

  for (let i = 0; i < key.length; i++) {
    let k1 = key.charCodeAt(i);

    k1 = Math.imul(k1, c1);
    k1 = (k1 << 15) | (k1 >>> 17);
    k1 = Math.imul(k1, c2);

    h1 ^= k1;
    h1 = (h1 << 13) | (h1 >>> 19);
    h1 = Math.imul(h1, 5) + 0xe6546b64;
  }

  h1 ^= key.length;

  // Finalization mix
  h1 ^= h1 >>> 16;
  h1 = Math.imul(h1, 0x85ebca6b);
  h1 ^= h1 >>> 13;
  h1 = Math.imul(h1, 0xc2b2ae35);
  h1 ^= h1 >>> 16;

  return h1 >>> 0; // Convert to unsigned 32-bit integer
}

// ============================================
// Service Implementation
// ============================================

/**
 * Assignment Service
 */
export class AssignmentService {
  private readonly keyPrefix: string;
  private readonly defaultEnvironment: string;
  private readonly logAssignments: boolean;

  constructor(
    private readonly experimentService: ExperimentService,
    private readonly redis?: Redis,
    config: ABTestingServiceConfig = {},
  ) {
    this.keyPrefix = config.keyPrefix || 'ab_assignments';
    this.defaultEnvironment = config.defaultEnvironment || 'production';
    this.logAssignments = config.logAssignments ?? false;
  }

  /**
   * Get assignment cache key
   */
  private getAssignmentKey(experimentKey: string, userId: string): string {
    return `${this.keyPrefix}:${experimentKey}:${userId}`;
  }

  /**
   * Generate consistent bucket for user
   */
  private getBucket(experimentKey: string, userId: string): number {
    const hashKey = `${experimentKey}:${userId}`;
    const hash = murmurhash3(hashKey);
    return hash % 100;
  }

  /**
   * Select variant based on bucket
   */
  private selectVariant(variants: ExperimentVariant[], bucket: number): ExperimentVariant {
    if (variants.length === 0) {
      throw new Error('Cannot select variant from empty variants array');
    }
    let cumulative = 0;
    for (const variant of variants) {
      cumulative += variant.weight;
      if (bucket < cumulative) {
        return variant;
      }
    }
    // Fallback to last variant (should not happen if weights sum to 100)
    const lastVariant = variants[variants.length - 1];
    if (!lastVariant) {
      throw new Error('Unexpected: no variants available for selection');
    }
    return lastVariant;
  }

  /**
   * Evaluate targeting rule
   */
  private evaluateRule(rule: ExperimentTargetingRule, context: ExperimentContext): boolean {
    if (!rule.enabled) return false;

    // Get attribute value from context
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
   * Check if user matches targeting rules
   */
  private matchesTargeting(experiment: Experiment, context: ExperimentContext): boolean {
    // If no targeting rules, everyone is targeted
    if (experiment.targetingRules.length === 0) {
      return true;
    }

    // Any matching rule includes the user
    return experiment.targetingRules.some((rule) => this.evaluateRule(rule, context));
  }

  /**
   * Get stored assignment from Redis
   */
  private async getStoredAssignment(
    experimentKey: string,
    userId: string,
  ): Promise<ExperimentAssignment | null> {
    if (!this.redis) return null;

    const key = this.getAssignmentKey(experimentKey, userId);
    const data = await this.redis.get(key);

    if (data) {
      try {
        return JSON.parse(data) as ExperimentAssignment;
      } catch {
        return null;
      }
    }

    return null;
  }

  /**
   * Store assignment in Redis
   */
  private async storeAssignment(
    experimentKey: string,
    userId: string,
    assignment: ExperimentAssignment,
  ): Promise<void> {
    if (!this.redis || !this.logAssignments) return;

    const key = this.getAssignmentKey(experimentKey, userId);
    // Store for 90 days
    await this.redis.setex(key, 90 * 24 * 60 * 60, JSON.stringify(assignment));
  }

  /**
   * Get variant assignment for a user
   */
  async getAssignment(
    experimentKey: string,
    context: ExperimentContext = {},
  ): Promise<ExperimentAssignment> {
    const now = new Date().toISOString();

    // Create not-in-experiment result
    const notInExperiment = (
      reason: ExperimentAssignment['reason'],
      variant?: ExperimentVariant,
    ): ExperimentAssignment => ({
      experimentKey,
      variant: variant || { id: '', name: 'control', weight: 100, isControl: true },
      inExperiment: false,
      reason,
      assignedAt: now,
    });

    // Get experiment
    const experiment = await this.experimentService.get(experimentKey);
    if (!experiment) {
      return notInExperiment('not_running');
    }

    // Check if experiment is running
    if (experiment.status !== 'running') {
      return notInExperiment('not_running');
    }

    // Check environment
    const currentEnv = context.environment || this.defaultEnvironment;
    if (experiment.environments.length > 0 && !experiment.environments.includes(currentEnv)) {
      return notInExperiment('not_targeted');
    }

    const userId = context.userId || context.sessionId;

    // Check blocklist
    if (userId && experiment.blocklist.includes(userId)) {
      const controlVariant = experiment.variants.find((v) => v.isControl) ?? experiment.variants[0];
      if (!controlVariant) {
        throw new Error(`Experiment '${experimentKey}' has no variants`);
      }
      return notInExperiment('blocklist', controlVariant);
    }

    // Check allowlist - force include in experiment
    if (userId && experiment.allowlist.includes(userId)) {
      // Check for stored assignment first (consistency)
      const stored = await this.getStoredAssignment(experimentKey, userId);
      if (stored) {
        return stored;
      }

      // Assign to first non-control variant if available, otherwise control
      const nonControlVariant = experiment.variants.find((v) => !v.isControl);
      const firstVariant = experiment.variants[0];
      const variant = nonControlVariant || firstVariant;

      if (!variant) {
        throw new Error(`Experiment '${experimentKey}' has no variants`);
      }

      const assignment: ExperimentAssignment = {
        experimentKey,
        variant,
        inExperiment: true,
        reason: 'allowlist',
        assignedAt: now,
      };

      await this.storeAssignment(experimentKey, userId, assignment);
      return assignment;
    }

    // Check targeting rules
    if (!this.matchesTargeting(experiment, context)) {
      return notInExperiment('not_targeted');
    }

    // No user ID means we can't do consistent assignment
    if (!userId) {
      // Random assignment for anonymous users
      const bucket = Math.floor(Math.random() * 100);

      // Check traffic allocation
      if (bucket >= experiment.trafficAllocation) {
        const controlVariant =
          experiment.variants.find((v) => v.isControl) || experiment.variants[0];
        return notInExperiment('traffic_excluded', controlVariant);
      }

      const variant = this.selectVariant(experiment.variants, bucket);
      return {
        experimentKey,
        variant,
        inExperiment: true,
        reason: 'assigned',
        assignedAt: now,
      };
    }

    // Check for existing assignment (sticky assignment)
    const existingAssignment = await this.getStoredAssignment(experimentKey, userId);
    if (existingAssignment) {
      return existingAssignment;
    }

    // Generate consistent bucket
    const bucket = this.getBucket(experimentKey, userId);

    // Check traffic allocation
    if (bucket >= experiment.trafficAllocation) {
      const controlVariant = experiment.variants.find((v) => v.isControl) || experiment.variants[0];
      return notInExperiment('traffic_excluded', controlVariant);
    }

    // Select variant
    const variant = this.selectVariant(experiment.variants, bucket);

    const assignment: ExperimentAssignment = {
      experimentKey,
      variant,
      inExperiment: true,
      reason: 'assigned',
      assignedAt: now,
    };

    // Store assignment for consistency
    await this.storeAssignment(experimentKey, userId, assignment);

    return assignment;
  }

  /**
   * Get assignments for multiple experiments
   */
  async getAssignments(
    experimentKeys: string[],
    context: ExperimentContext = {},
  ): Promise<Record<string, ExperimentAssignment>> {
    const results: Record<string, ExperimentAssignment> = {};

    await Promise.all(
      experimentKeys.map(async (key) => {
        results[key] = await this.getAssignment(key, context);
      }),
    );

    return results;
  }

  /**
   * Get all running experiment assignments for a user
   */
  async getAllAssignments(context: ExperimentContext = {}): Promise<ExperimentAssignment[]> {
    const runningExperiments = await this.experimentService.getRunning();
    const assignments: ExperimentAssignment[] = [];

    for (const experiment of runningExperiments) {
      const assignment = await this.getAssignment(experiment.key, context);
      assignments.push(assignment);
    }

    return assignments;
  }

  /**
   * Force assign a user to a specific variant (for testing)
   */
  async forceAssignment(
    experimentKey: string,
    userId: string,
    variantId: string,
  ): Promise<ExperimentAssignment> {
    const experiment = await this.experimentService.get(experimentKey);
    if (!experiment) {
      throw new Error(`Experiment '${experimentKey}' not found`);
    }

    const variant = experiment.variants.find((v) => v.id === variantId);
    if (!variant) {
      throw new Error(`Variant '${variantId}' not found in experiment`);
    }

    const assignment: ExperimentAssignment = {
      experimentKey,
      variant,
      inExperiment: true,
      reason: 'allowlist',
      assignedAt: new Date().toISOString(),
    };

    await this.storeAssignment(experimentKey, userId, assignment);
    return assignment;
  }

  /**
   * Clear a user's assignment (re-randomize on next request)
   */
  async clearAssignment(experimentKey: string, userId: string): Promise<void> {
    if (!this.redis) return;

    const key = this.getAssignmentKey(experimentKey, userId);
    await this.redis.del(key);
  }

  /**
   * Get variant by ID from experiment
   */
  async getVariant(experimentKey: string, variantId: string): Promise<ExperimentVariant | null> {
    const experiment = await this.experimentService.get(experimentKey);
    if (!experiment) {
      return null;
    }

    return experiment.variants.find((v) => v.id === variantId) || null;
  }

  /**
   * Check if a feature/variant is enabled (convenience method)
   */
  async isVariantEnabled(
    experimentKey: string,
    variantName: string,
    context: ExperimentContext = {},
  ): Promise<boolean> {
    const assignment = await this.getAssignment(experimentKey, context);
    return assignment.inExperiment && assignment.variant.name === variantName;
  }
}

/**
 * Create assignment service instance
 */
export function createAssignmentService(
  experimentService: ExperimentService,
  redis?: Redis,
  config?: ABTestingServiceConfig,
): AssignmentService {
  return new AssignmentService(experimentService, redis, config);
}
