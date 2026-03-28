/**
 * Analytics Service
 *
 * Tracks events and calculates statistical significance for A/B experiments.
 *
 * @example
 * ```typescript
 * import { AnalyticsService } from '@boilerplate/shared-backend/ab-testing';
 *
 * const analytics = new AnalyticsService(experimentService, redisClient, {
 *   confidenceLevel: 0.95,
 *   minSampleSize: 100,
 * });
 *
 * // Track a conversion event
 * await analytics.trackEvent({
 *   experimentKey: 'new-checkout-flow',
 *   eventName: 'purchase',
 *   userId: 'user123',
 *   properties: { value: 99.99 },
 * });
 *
 * // Get experiment results
 * const results = await analytics.getResults('new-checkout-flow', 'purchase_completed');
 * console.log(`Winner: ${results.winner?.variantName}`);
 * ```
 */

import type { Redis } from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import type {
  Experiment,
  ExperimentEvent,
  ExperimentResults,
  VariantStats,
  StatisticalSignificance,
  TrackEventInput,
  ABTestingServiceConfig,
} from '@boilerplate/types';
import type { ExperimentService } from './experiment.service';

// ============================================
// Statistical Functions
// ============================================

/**
 * Standard normal cumulative distribution function (approximation)
 */
function normalCdf(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  z = Math.abs(z) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * z);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

  return 0.5 * (1.0 + sign * y);
}

/**
 * Calculate Z-score for two proportions
 */
function calculateZScore(p1: number, n1: number, p2: number, n2: number): number {
  const p = (p1 * n1 + p2 * n2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));

  if (se === 0) return 0;
  return (p1 - p2) / se;
}

/**
 * Calculate P-value from Z-score (two-tailed test)
 */
function calculatePValue(zScore: number): number {
  return 2 * (1 - normalCdf(Math.abs(zScore)));
}

/**
 * Calculate confidence interval for a proportion
 * Exported for external use, such as displaying confidence bounds in UI
 */
export function calculateConfidenceInterval(
  p: number,
  n: number,
  confidenceLevel: number,
): { lower: number; upper: number } {
  // Z-score for confidence level (e.g., 1.96 for 95%)
  const zScores: Record<number, number> = {
    0.9: 1.645,
    0.95: 1.96,
    0.99: 2.576,
  };
  const z = zScores[confidenceLevel] || 1.96;

  const se = Math.sqrt((p * (1 - p)) / n);
  const margin = z * se;

  return {
    lower: Math.max(0, p - margin),
    upper: Math.min(1, p + margin),
  };
}

// ============================================
// Service Implementation
// ============================================

/**
 * Analytics Service
 */
export class AnalyticsService {
  private readonly keyPrefix: string;
  private readonly enableTracking: boolean;
  private readonly minSampleSize: number;
  private readonly confidenceLevel: number;

  constructor(
    private readonly experimentService: ExperimentService,
    private readonly redis: Redis,
    config: ABTestingServiceConfig = {},
  ) {
    this.keyPrefix = config.keyPrefix || 'ab_analytics';
    this.enableTracking = config.enableTracking ?? true;
    this.minSampleSize = config.minSampleSize ?? 100;
    this.confidenceLevel = config.confidenceLevel ?? 0.95;
  }

  /**
   * Get events key for experiment
   */
  private getEventsKey(experimentKey: string): string {
    return `${this.keyPrefix}:events:${experimentKey}`;
  }

  /**
   * Get assignments count key
   */
  private getAssignmentsKey(experimentKey: string, variantId: string): string {
    return `${this.keyPrefix}:assignments:${experimentKey}:${variantId}`;
  }

  /**
   * Get conversions count key
   */
  private getConversionsKey(experimentKey: string, variantId: string, eventName: string): string {
    return `${this.keyPrefix}:conversions:${experimentKey}:${variantId}:${eventName}`;
  }

  /**
   * Get revenue key
   */
  private getRevenueKey(experimentKey: string, variantId: string, eventName: string): string {
    return `${this.keyPrefix}:revenue:${experimentKey}:${variantId}:${eventName}`;
  }

  /**
   * Get unique users key (for deduplication)
   */
  private getUniqueUsersKey(experimentKey: string, variantId: string, eventName: string): string {
    return `${this.keyPrefix}:unique:${experimentKey}:${variantId}:${eventName}`;
  }

  /**
   * Track assignment (called by AssignmentService)
   */
  async trackAssignment(experimentKey: string, variantId: string): Promise<void> {
    if (!this.enableTracking) return;

    const key = this.getAssignmentsKey(experimentKey, variantId);
    await this.redis.incr(key);
  }

  /**
   * Track an event/conversion
   */
  async trackEvent(input: TrackEventInput): Promise<ExperimentEvent> {
    const experiment = await this.experimentService.get(input.experimentKey);
    if (!experiment) {
      throw new Error(`Experiment '${input.experimentKey}' not found`);
    }

    // Find the goal matching this event
    const goal = experiment.goals.find((g) => g.eventName === input.eventName);
    if (!goal) {
      throw new Error(
        `Goal with event '${input.eventName}' not found in experiment '${input.experimentKey}'`,
      );
    }

    // Get user's variant (we need this for proper attribution)
    // In a real implementation, you'd get this from the assignment service
    // For now, we'll require the variant to be passed or look it up
    const variantId = (input.properties as Record<string, unknown>)?.['variantId'] as string;
    if (!variantId) {
      throw new Error('variantId is required in event properties for proper attribution');
    }

    // Use conditional spreading for optional properties
    const event: ExperimentEvent = {
      id: uuidv4(),
      experimentKey: input.experimentKey,
      variantId,
      userId: input.userId,
      ...(input.sessionId !== undefined && { sessionId: input.sessionId }),
      eventName: input.eventName,
      ...(input.properties !== undefined && { properties: input.properties }),
      timestamp: new Date().toISOString(),
    };

    if (!this.enableTracking) {
      return event;
    }

    // Store event in Redis list
    const eventsKey = this.getEventsKey(input.experimentKey);
    await this.redis.lpush(eventsKey, JSON.stringify(event));

    // Check for unique user (deduplication)
    const uniqueKey = this.getUniqueUsersKey(input.experimentKey, variantId, input.eventName);
    const isNewUser = await this.redis.sadd(uniqueKey, input.userId);

    // Only count conversion if this is the first time for this user
    if (isNewUser) {
      // Increment conversion count
      const conversionsKey = this.getConversionsKey(
        input.experimentKey,
        variantId,
        input.eventName,
      );
      await this.redis.incr(conversionsKey);

      // Track revenue if applicable
      if (goal.type === 'revenue' && input.properties?.value) {
        const revenueKey = this.getRevenueKey(input.experimentKey, variantId, input.eventName);
        await this.redis.incrbyfloat(revenueKey, Number(input.properties.value));
      }
    }

    return event;
  }

  /**
   * Get events for an experiment
   */
  async getEvents(experimentKey: string, limit: number = 100): Promise<ExperimentEvent[]> {
    const eventsKey = this.getEventsKey(experimentKey);
    const events = await this.redis.lrange(eventsKey, 0, limit - 1);

    return events.map((e) => JSON.parse(e) as ExperimentEvent);
  }

  /**
   * Get variant statistics
   */
  async getVariantStats(experiment: Experiment, eventName: string): Promise<VariantStats[]> {
    const stats: VariantStats[] = [];

    for (const variant of experiment.variants) {
      // Get sample size (assignments)
      const assignmentsKey = this.getAssignmentsKey(experiment.key, variant.id);
      const sampleSize = parseInt((await this.redis.get(assignmentsKey)) || '0', 10);

      // Get conversions
      const conversionsKey = this.getConversionsKey(experiment.key, variant.id, eventName);
      const conversions = parseInt((await this.redis.get(conversionsKey)) || '0', 10);

      // Get revenue
      const revenueKey = this.getRevenueKey(experiment.key, variant.id, eventName);
      const revenue = parseFloat((await this.redis.get(revenueKey)) || '0');

      // Get unique event count
      const uniqueKey = this.getUniqueUsersKey(experiment.key, variant.id, eventName);
      const uniqueCount = await this.redis.scard(uniqueKey);

      // Use conditional spreading for optional properties
      const variantStats: VariantStats = {
        variantId: variant.id,
        variantName: variant.name,
        sampleSize,
        conversions,
        conversionRate: sampleSize > 0 ? conversions / sampleSize : 0,
        ...(revenue > 0 && { revenue }),
        ...(sampleSize > 0 && revenue > 0 && { averageRevenue: revenue / sampleSize }),
        engagement: {
          totalEvents: uniqueCount,
          eventsPerUser: sampleSize > 0 ? uniqueCount / sampleSize : 0,
        },
      };
      stats.push(variantStats);
    }

    return stats;
  }

  /**
   * Calculate statistical significance between control and variant
   */
  calculateSignificance(
    controlStats: VariantStats,
    variantStats: VariantStats,
  ): StatisticalSignificance {
    const p1 = controlStats.conversionRate;
    const n1 = controlStats.sampleSize;
    const p2 = variantStats.conversionRate;
    const n2 = variantStats.sampleSize;

    // Not enough data
    if (n1 < this.minSampleSize || n2 < this.minSampleSize) {
      return {
        isSignificant: false,
        confidence: 0,
        pValue: 1,
        relativeImprovement: 0,
        confidenceInterval: { lower: 0, upper: 0 },
      };
    }

    const zScore = calculateZScore(p1, n1, p2, n2);
    const pValue = calculatePValue(zScore);
    const confidence = 1 - pValue;
    const isSignificant = pValue < 1 - this.confidenceLevel;

    // Calculate relative improvement
    const relativeImprovement = p1 > 0 ? (p2 - p1) / p1 : p2 > 0 ? 1 : 0;

    // Confidence interval for the difference
    const diff = p2 - p1;
    const seDiff = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
    const zConfidence = this.confidenceLevel === 0.95 ? 1.96 : 1.645;
    const margin = zConfidence * seDiff;

    return {
      isSignificant,
      confidence,
      pValue,
      relativeImprovement,
      confidenceInterval: {
        lower: diff - margin,
        upper: diff + margin,
      },
    };
  }

  /**
   * Get experiment results
   */
  async getResults(experimentKey: string, goalName?: string): Promise<ExperimentResults> {
    const experiment = await this.experimentService.get(experimentKey);
    if (!experiment) {
      throw new Error(`Experiment '${experimentKey}' not found`);
    }

    // Find goal
    let goal = experiment.goals.find((g) => g.isPrimary);
    if (goalName) {
      goal = experiment.goals.find((g) => g.name === goalName);
    }
    if (!goal) {
      goal = experiment.goals[0];
    }
    if (!goal) {
      throw new Error(`No goals defined for experiment '${experimentKey}'`);
    }

    // Get variant stats
    const variantStats = await this.getVariantStats(experiment, goal.eventName);
    const totalSampleSize = variantStats.reduce((sum, v) => sum + v.sampleSize, 0);

    // Find control variant
    const controlVariant = experiment.variants.find((v) => v.isControl);
    const controlStats = variantStats.find((v) => v.variantId === controlVariant?.id);

    // Find best performing variant
    let winner: ExperimentResults['winner'] = undefined;
    let hasReachedSignificance = false;

    if (controlStats) {
      let bestVariant: VariantStats | null = null;
      let bestSignificance: StatisticalSignificance | null = null;

      for (const stats of variantStats) {
        // Skip control
        if (stats.variantId === controlStats.variantId) continue;

        const significance = this.calculateSignificance(controlStats, stats);

        if (significance.isSignificant && significance.relativeImprovement > 0) {
          hasReachedSignificance = true;

          if (
            !bestVariant ||
            significance.relativeImprovement > (bestSignificance?.relativeImprovement || 0)
          ) {
            bestVariant = stats;
            bestSignificance = significance;
          }
        }
      }

      if (bestVariant && bestSignificance) {
        winner = {
          variantId: bestVariant.variantId,
          variantName: bestVariant.variantName,
          significance: bestSignificance,
        };
      }
    }

    // Generate recommendation
    let recommendation: ExperimentResults['recommendation'] = undefined;
    if (totalSampleSize < this.minSampleSize * experiment.variants.length) {
      recommendation = 'increase_sample';
    } else if (hasReachedSignificance && winner) {
      recommendation = 'stop_winner';
    } else if (totalSampleSize > this.minSampleSize * 10) {
      // Ran for a while with no significant result
      recommendation = 'stop_no_effect';
    } else {
      recommendation = 'continue';
    }

    // Use conditional spreading for optional winner
    const results: ExperimentResults = {
      experimentKey,
      goalName: goal.name,
      analyzedAt: new Date().toISOString(),
      totalSampleSize,
      variants: variantStats,
      ...(winner !== undefined && { winner }),
      hasReachedSignificance,
      recommendation,
    };
    return results;
  }

  /**
   * Get results for all goals
   */
  async getAllResults(experimentKey: string): Promise<ExperimentResults[]> {
    const experiment = await this.experimentService.get(experimentKey);
    if (!experiment) {
      throw new Error(`Experiment '${experimentKey}' not found`);
    }

    const results: ExperimentResults[] = [];
    for (const goal of experiment.goals) {
      const result = await this.getResults(experimentKey, goal.name);
      results.push(result);
    }

    return results;
  }

  /**
   * Clear analytics data for an experiment
   */
  async clearData(experimentKey: string): Promise<void> {
    const experiment = await this.experimentService.get(experimentKey);
    if (!experiment) {
      throw new Error(`Experiment '${experimentKey}' not found`);
    }

    const keysToDelete: string[] = [this.getEventsKey(experimentKey)];

    for (const variant of experiment.variants) {
      keysToDelete.push(this.getAssignmentsKey(experimentKey, variant.id));

      for (const goal of experiment.goals) {
        keysToDelete.push(this.getConversionsKey(experimentKey, variant.id, goal.eventName));
        keysToDelete.push(this.getRevenueKey(experimentKey, variant.id, goal.eventName));
        keysToDelete.push(this.getUniqueUsersKey(experimentKey, variant.id, goal.eventName));
      }
    }

    if (keysToDelete.length > 0) {
      await this.redis.del(...keysToDelete);
    }
  }

  /**
   * Export events as CSV
   */
  async exportEvents(experimentKey: string): Promise<string> {
    const events = await this.getEvents(experimentKey, 10000);

    const headers = [
      'id',
      'experimentKey',
      'variantId',
      'userId',
      'sessionId',
      'eventName',
      'timestamp',
      'properties',
    ];

    const rows = events.map((e) => [
      e.id,
      e.experimentKey,
      e.variantId,
      e.userId,
      e.sessionId || '',
      e.eventName,
      e.timestamp,
      JSON.stringify(e.properties || {}),
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}

/**
 * Create analytics service instance
 */
export function createAnalyticsService(
  experimentService: ExperimentService,
  redis: Redis,
  config?: ABTestingServiceConfig,
): AnalyticsService {
  return new AnalyticsService(experimentService, redis, config);
}
