import { Metrics, getMetrics } from '../metrics';
import type { Counter, Gauge, Histogram } from 'prom-client';

export interface BusinessMetricsConfig {
  metrics?: Metrics;
}

/**
 * Business metrics for monitoring application-specific KPIs
 */
export class BusinessMetrics {
  private metrics: Metrics;

  // Authentication metrics
  private loginAttemptsTotal: Counter;
  private activeSessions: Gauge;
  private registrationsTotal: Counter;
  private passwordResetsTotal: Counter;

  // Generic business operation metrics
  private operationsTotal: Counter;
  private operationDuration: Histogram;
  private operationErrors: Counter;

  // User activity metrics
  private activeUsers: Gauge;
  private userActionsTotal: Counter;

  // Payment metrics (generic)
  private paymentsTotal: Counter;
  private paymentAmountTotal: Counter;
  private paymentDuration: Histogram;

  constructor(config: BusinessMetricsConfig = {}) {
    this.metrics = config.metrics || getMetrics();

    // ============ Authentication Metrics ============

    this.loginAttemptsTotal = this.metrics.createCounter(
      'auth_login_attempts_total',
      'Total number of login attempts',
      ['status', 'method', 'reason'],
    );

    this.activeSessions = this.metrics.createGauge(
      'auth_active_sessions',
      'Number of currently active user sessions',
      ['session_type'],
    );

    this.registrationsTotal = this.metrics.createCounter(
      'auth_registrations_total',
      'Total number of user registrations',
      ['status', 'source'],
    );

    this.passwordResetsTotal = this.metrics.createCounter(
      'auth_password_resets_total',
      'Total number of password reset requests',
      ['status'],
    );

    // ============ Generic Business Operations ============

    this.operationsTotal = this.metrics.createCounter(
      'business_operations_total',
      'Total number of business operations',
      ['operation', 'status', 'entity'],
    );

    this.operationDuration = this.metrics.createHistogram(
      'business_operation_duration_seconds',
      'Duration of business operations in seconds',
      ['operation', 'entity'],
      [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
    );

    this.operationErrors = this.metrics.createCounter(
      'business_operation_errors_total',
      'Total number of business operation errors',
      ['operation', 'entity', 'error_type'],
    );

    // ============ User Activity Metrics ============

    this.activeUsers = this.metrics.createGauge(
      'active_users_total',
      'Number of active users in a time window',
      ['window'],
    );

    this.userActionsTotal = this.metrics.createCounter(
      'user_actions_total',
      'Total number of user actions',
      ['action', 'entity'],
    );

    // ============ Payment Metrics ============

    this.paymentsTotal = this.metrics.createCounter(
      'payments_total',
      'Total number of payment attempts',
      ['status', 'provider', 'type'],
    );

    this.paymentAmountTotal = this.metrics.createCounter(
      'payment_amount_total',
      'Total amount of payments processed (in cents/smallest unit)',
      ['status', 'currency'],
    );

    this.paymentDuration = this.metrics.createHistogram(
      'payment_duration_seconds',
      'Duration of payment processing in seconds',
      ['provider', 'type'],
      [0.1, 0.5, 1, 2, 5, 10, 30],
    );
  }

  // ============ Authentication Methods ============

  /**
   * Record a login attempt
   */
  recordLoginAttempt(
    status: 'success' | 'failure',
    method: string = 'password',
    reason?: string,
  ): void {
    this.loginAttemptsTotal.inc({
      status,
      method,
      reason: reason || '',
    });
  }

  /**
   * Update active sessions count
   */
  setActiveSessions(count: number, sessionType: string = 'web'): void {
    this.activeSessions.set({ session_type: sessionType }, count);
  }

  /**
   * Increment active sessions
   */
  incrementSessions(sessionType: string = 'web'): void {
    this.activeSessions.inc({ session_type: sessionType });
  }

  /**
   * Decrement active sessions
   */
  decrementSessions(sessionType: string = 'web'): void {
    this.activeSessions.dec({ session_type: sessionType });
  }

  /**
   * Record a user registration
   */
  recordRegistration(status: 'success' | 'failure', source: string = 'web'): void {
    this.registrationsTotal.inc({ status, source });
  }

  /**
   * Record a password reset request
   */
  recordPasswordReset(status: 'requested' | 'completed' | 'failed'): void {
    this.passwordResetsTotal.inc({ status });
  }

  // ============ Business Operation Methods ============

  /**
   * Record a business operation
   */
  recordOperation(
    operation: string,
    entity: string,
    status: 'success' | 'failure' = 'success',
  ): void {
    this.operationsTotal.inc({ operation, entity, status });
  }

  /**
   * Start timing a business operation - returns end function
   */
  startOperationTimer(operation: string, entity: string): () => void {
    return this.operationDuration.startTimer({ operation, entity });
  }

  /**
   * Observe operation duration directly
   */
  observeOperationDuration(operation: string, entity: string, durationSeconds: number): void {
    this.operationDuration.observe({ operation, entity }, durationSeconds);
  }

  /**
   * Record a business operation error
   */
  recordOperationError(operation: string, entity: string, errorType: string): void {
    this.operationErrors.inc({ operation, entity, error_type: errorType });
  }

  /**
   * Wrap an async operation with metrics
   */
  async withMetrics<T>(operation: string, entity: string, fn: () => Promise<T>): Promise<T> {
    const endTimer = this.startOperationTimer(operation, entity);

    try {
      const result = await fn();
      this.recordOperation(operation, entity, 'success');
      return result;
    } catch (error) {
      this.recordOperation(operation, entity, 'failure');
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      this.recordOperationError(operation, entity, errorType);
      throw error;
    } finally {
      endTimer();
    }
  }

  // ============ User Activity Methods ============

  /**
   * Update active users count
   */
  setActiveUsers(count: number, window: string = '15m'): void {
    this.activeUsers.set({ window }, count);
  }

  /**
   * Record a user action
   */
  recordUserAction(action: string, entity: string = 'general'): void {
    this.userActionsTotal.inc({ action, entity });
  }

  // ============ Payment Methods ============

  /**
   * Record a payment attempt
   */
  recordPayment(
    status: 'success' | 'failure' | 'pending',
    provider: string,
    type: string = 'one-time',
  ): void {
    this.paymentsTotal.inc({ status, provider, type });
  }

  /**
   * Record payment amount (in smallest currency unit, e.g., cents)
   */
  recordPaymentAmount(
    amount: number,
    status: 'success' | 'failure',
    currency: string = 'USD',
  ): void {
    this.paymentAmountTotal.inc({ status, currency }, amount);
  }

  /**
   * Start timing a payment - returns end function
   */
  startPaymentTimer(provider: string, type: string = 'one-time'): () => void {
    return this.paymentDuration.startTimer({ provider, type });
  }

  /**
   * Wrap a payment operation with metrics
   */
  async withPaymentMetrics<T>(provider: string, type: string, fn: () => Promise<T>): Promise<T> {
    const endTimer = this.startPaymentTimer(provider, type);

    try {
      const result = await fn();
      this.recordPayment('success', provider, type);
      return result;
    } catch (error) {
      this.recordPayment('failure', provider, type);
      throw error;
    } finally {
      endTimer();
    }
  }
}

let defaultBusinessMetrics: BusinessMetrics | null = null;

/**
 * Initialize business metrics
 */
export const initializeBusinessMetrics = (config?: BusinessMetricsConfig): BusinessMetrics => {
  defaultBusinessMetrics = new BusinessMetrics(config);
  return defaultBusinessMetrics;
};

/**
 * Get business metrics instance
 */
export const getBusinessMetrics = (): BusinessMetrics => {
  if (!defaultBusinessMetrics) {
    throw new Error('BusinessMetrics not initialized. Call initializeBusinessMetrics() first.');
  }
  return defaultBusinessMetrics;
};
