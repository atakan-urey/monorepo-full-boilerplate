/**
 * A/B Testing Types
 *
 * Types for experiment management, variant assignment, and analytics.
 *
 * @module @boilerplate/types/ab-testing
 */

// ============================================
// Experiment Types
// ============================================

/**
 * Experiment status
 */
export type ExperimentStatus = 'draft' | 'running' | 'paused' | 'completed' | 'archived';

/**
 * Experiment variant
 */
export interface ExperimentVariant {
  /** Unique variant identifier */
  id: string;
  /** Variant name (e.g., 'control', 'variant-a') */
  name: string;
  /** Display description */
  description?: string;
  /** Traffic weight (0-100, sum of all variants should be 100) */
  weight: number;
  /** Variant-specific configuration */
  config?: Record<string, unknown>;
  /** Whether this is the control variant */
  isControl?: boolean;
}

/**
 * Targeting rule for experiments
 */
export interface ExperimentTargetingRule {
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
 * Goal/metric for experiment
 */
export interface ExperimentGoal {
  /** Goal identifier */
  id: string;
  /** Goal name (e.g., 'signup_completed', 'purchase_made') */
  name: string;
  /** Goal type */
  type: 'conversion' | 'revenue' | 'engagement' | 'custom';
  /** Event name to track */
  eventName: string;
  /** Whether this is the primary goal */
  isPrimary?: boolean;
}

/**
 * Experiment definition
 */
export interface Experiment {
  /** Unique experiment identifier */
  id: string;
  /** Experiment key (used in code) */
  key: string;
  /** Display name */
  name: string;
  /** Description */
  description?: string;
  /** Current status */
  status: ExperimentStatus;
  /** Experiment variants */
  variants: ExperimentVariant[];
  /** Targeting rules */
  targetingRules: ExperimentTargetingRule[];
  /** Experiment goals */
  goals: ExperimentGoal[];
  /** Percentage of traffic to include (0-100) */
  trafficAllocation: number;
  /** User allowlist */
  allowlist: string[];
  /** User blocklist */
  blocklist: string[];
  /** Environments where experiment runs */
  environments: string[];
  /** Associated feature flag key (optional) */
  featureFlagKey?: string;
  /** Start date */
  startDate?: string;
  /** End date */
  endDate?: string;
  /** Creation timestamp */
  createdAt: string;
  /** Last update timestamp */
  updatedAt: string;
  /** Creator user ID */
  createdBy?: string;
  /** Metadata */
  metadata?: Record<string, unknown>;
}

// ============================================
// Assignment Types
// ============================================

/**
 * User context for experiment assignment
 */
export interface ExperimentContext {
  userId?: string;
  sessionId?: string;
  email?: string;
  role?: string;
  attributes?: Record<string, string | number | boolean>;
  environment?: string;
}

/**
 * Assignment result
 */
export interface ExperimentAssignment {
  /** Experiment key */
  experimentKey: string;
  /** Assigned variant */
  variant: ExperimentVariant;
  /** Whether user is in experiment */
  inExperiment: boolean;
  /** Assignment reason */
  reason:
    | 'assigned'
    | 'allowlist'
    | 'blocklist'
    | 'not_targeted'
    | 'traffic_excluded'
    | 'not_running';
  /** Assignment timestamp */
  assignedAt: string;
}

/**
 * Bulk assignment result
 */
export interface BulkAssignmentResult {
  /** User identifier */
  userId: string;
  /** Assignments per experiment */
  assignments: Record<string, ExperimentAssignment>;
}

// ============================================
// Analytics Types
// ============================================

/**
 * Event properties
 */
export interface ExperimentEventProperties {
  /** Event value (for revenue/engagement) */
  value?: number;
  /** Custom properties */
  [key: string]: unknown;
}

/**
 * Tracked event
 */
export interface ExperimentEvent {
  /** Event identifier */
  id: string;
  /** Experiment key */
  experimentKey: string;
  /** Variant ID */
  variantId: string;
  /** User identifier */
  userId: string;
  /** Session identifier */
  sessionId?: string;
  /** Event name */
  eventName: string;
  /** Event properties */
  properties?: ExperimentEventProperties;
  /** Event timestamp */
  timestamp: string;
}

/**
 * Variant statistics
 */
export interface VariantStats {
  /** Variant ID */
  variantId: string;
  /** Variant name */
  variantName: string;
  /** Number of users assigned */
  sampleSize: number;
  /** Number of conversions */
  conversions: number;
  /** Conversion rate (0-1) */
  conversionRate: number;
  /** Total revenue (for revenue goals) */
  revenue?: number;
  /** Average revenue per user */
  averageRevenue?: number;
  /** Engagement metrics */
  engagement?: {
    totalEvents: number;
    eventsPerUser: number;
  };
}

/**
 * Statistical significance result
 */
export interface StatisticalSignificance {
  /** Whether result is statistically significant */
  isSignificant: boolean;
  /** Confidence level (0-1) */
  confidence: number;
  /** P-value */
  pValue: number;
  /** Relative improvement over control */
  relativeImprovement: number;
  /** Confidence interval */
  confidenceInterval: {
    lower: number;
    upper: number;
  };
}

/**
 * Experiment results
 */
export interface ExperimentResults {
  /** Experiment key */
  experimentKey: string;
  /** Goal name */
  goalName: string;
  /** Analysis timestamp */
  analyzedAt: string;
  /** Total sample size */
  totalSampleSize: number;
  /** Variant statistics */
  variants: VariantStats[];
  /** Winner variant (if any) */
  winner?: {
    variantId: string;
    variantName: string;
    significance: StatisticalSignificance;
  };
  /** Whether experiment has reached statistical significance */
  hasReachedSignificance: boolean;
  /** Recommended action */
  recommendation?: 'continue' | 'stop_winner' | 'stop_no_effect' | 'increase_sample';
}

// ============================================
// Input Types
// ============================================

/**
 * Create experiment input
 */
export interface CreateExperimentInput {
  key: string;
  name: string;
  description?: string;
  variants: Omit<ExperimentVariant, 'id'>[];
  targetingRules?: Omit<ExperimentTargetingRule, 'id'>[];
  goals?: Omit<ExperimentGoal, 'id'>[];
  trafficAllocation?: number;
  environments?: string[];
  featureFlagKey?: string;
  startDate?: string;
  endDate?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Update experiment input
 */
export interface UpdateExperimentInput {
  name?: string;
  description?: string;
  status?: ExperimentStatus;
  variants?: ExperimentVariant[];
  targetingRules?: ExperimentTargetingRule[];
  goals?: ExperimentGoal[];
  trafficAllocation?: number;
  allowlist?: string[];
  blocklist?: string[];
  environments?: string[];
  startDate?: string;
  endDate?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Track event input
 */
export interface TrackEventInput {
  experimentKey: string;
  eventName: string;
  userId: string;
  sessionId?: string;
  properties?: ExperimentEventProperties;
}

// ============================================
// Service Configuration
// ============================================

/**
 * A/B Testing service configuration
 */
export interface ABTestingServiceConfig {
  /** Redis key prefix */
  keyPrefix?: string;
  /** Default environment */
  defaultEnvironment?: string;
  /** Cache TTL in seconds */
  cacheTtl?: number;
  /** Enable assignment logging */
  logAssignments?: boolean;
  /** Enable event tracking */
  enableTracking?: boolean;
  /** Minimum sample size for significance */
  minSampleSize?: number;
  /** Confidence level for significance (0-1) */
  confidenceLevel?: number;
}
