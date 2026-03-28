/**
 * Feature Flags Module
 *
 * Provides feature flag management with Redis caching, percentage rollouts,
 * user targeting, and A/B testing support.
 *
 * @example
 * ```typescript
 * import { FeatureFlagService } from '@boilerplate/shared-backend/feature-flags';
 *
 * // Initialize service
 * const featureFlags = new FeatureFlagService(redisClient, {
 *   keyPrefix: 'ff',
 *   cacheTtl: 60,
 * });
 *
 * // Check if feature is enabled
 * const useNewCheckout = await featureFlags.isEnabled('new-checkout', {
 *   userId: user.id,
 *   role: user.role,
 * });
 * ```
 *
 * @module @boilerplate/shared-backend/feature-flags
 */

// Service
export { FeatureFlagService, createFeatureFlagService } from './feature-flag.service';

export type {
  FeatureFlag,
  FeatureFlagContext,
  TargetingRule,
  CreateFeatureFlagInput,
  UpdateFeatureFlagInput,
  FeatureFlagServiceConfig,
} from './feature-flag.service';
