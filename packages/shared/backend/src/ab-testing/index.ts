/**
 * A/B Testing Module
 *
 * Provides experiment management, variant assignment, and analytics
 * for running A/B tests with statistical significance analysis.
 *
 * @example
 * ```typescript
 * import {
 *   ExperimentService,
 *   AssignmentService,
 *   AnalyticsService,
 *   createABTestingMiddleware,
 * } from '@boilerplate/shared-backend/ab-testing';
 *
 * // Initialize services
 * const experiments = new ExperimentService(redisClient);
 * const assignments = new AssignmentService(experiments, redisClient, {
 *   logAssignments: true,
 * });
 * const analytics = new AnalyticsService(experiments, redisClient, {
 *   confidenceLevel: 0.95,
 *   minSampleSize: 100,
 * });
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
 *
 * // Get variant assignment in route handler
 * app.get('/checkout', async (req, res) => {
 *   const assignment = await assignments.getAssignment('new-checkout-flow', {
 *     userId: req.user?.id,
 *   });
 *
 *   if (assignment.inExperiment && assignment.variant.name === 'variant-a') {
 *     // Render new checkout
 *   } else {
 *     // Render control checkout
 *   }
 * });
 *
 * // Track conversion
 * app.post('/purchase', async (req, res) => {
 *   await analytics.trackEvent({
 *     experimentKey: 'new-checkout-flow',
 *     eventName: 'purchase',
 *     userId: req.user.id,
 *     properties: {
 *       variantId: req.session.variantId,
 *       value: req.body.total,
 *     },
 *   });
 * });
 *
 * // Get results
 * const results = await analytics.getResults('new-checkout-flow');
 * if (results.winner) {
 *   console.log(`Winner: ${results.winner.variantName} with ${results.winner.significance.relativeImprovement * 100}% improvement`);
 * }
 * ```
 *
 * @module @boilerplate/shared-backend/ab-testing
 */

// Experiment Service
export { ExperimentService, createExperimentService } from './experiment.service';

// Assignment Service
export { AssignmentService, createAssignmentService } from './assignment.service';

// Analytics Service
export { AnalyticsService, createAnalyticsService } from './analytics.service';

// Re-export types from @boilerplate/types
export type {
  // Experiment types
  ExperimentStatus,
  ExperimentVariant,
  ExperimentTargetingRule,
  ExperimentGoal,
  Experiment,
  CreateExperimentInput,
  UpdateExperimentInput,
  // Assignment types
  ExperimentContext,
  ExperimentAssignment,
  BulkAssignmentResult,
  // Analytics types
  ExperimentEventProperties,
  ExperimentEvent,
  VariantStats,
  StatisticalSignificance,
  ExperimentResults,
  TrackEventInput,
  // Config
  ABTestingServiceConfig,
} from '@boilerplate/types';
