import * as promClient from 'prom-client';
import { Metrics, initializeMetrics } from '../metrics';
import { RateLimitMetrics } from '../metrics/rate-limit.metrics';
import { DatabaseMetrics } from '../metrics/database.metrics';
import { BusinessMetrics } from '../metrics/business.metrics';
import { QueueMetrics } from '../metrics/queue.metrics';
import { initializeAllExtendedMetrics } from '../metrics/index';

describe('Extended Metrics - Integration', () => {
  let metrics: Metrics;

  beforeEach(() => {
    // Reset metrics registry
    promClient.register.clear();

    metrics = initializeMetrics({
      serviceName: 'test-service',
      enableDefaultMetrics: false,
    });
  });

  describe('RateLimitMetrics', () => {
    let rateLimitMetrics: RateLimitMetrics;

    beforeEach(() => {
      rateLimitMetrics = new RateLimitMetrics({ metrics });
    });

    it('should record rate limit hits', async () => {
      rateLimitMetrics.recordHit('/api/users', 'GET');
      rateLimitMetrics.recordHit('/api/users', 'GET');
      rateLimitMetrics.recordHit('/api/posts', 'POST');

      const output = await metrics.getMetrics();

      expect(output).toContain('rate_limit_hits_total');
      expect(output).toContain('endpoint="/api/users"');
      expect(output).toContain('endpoint="/api/posts"');
    });

    it('should record blocked requests', async () => {
      rateLimitMetrics.recordBlocked('/api/login', 'POST');
      rateLimitMetrics.recordBlocked('/api/login', 'POST');

      const output = await metrics.getMetrics();

      expect(output).toContain('rate_limit_blocked_total');
      expect(output).toContain('endpoint="/api/login"');
    });

    it('should set remaining limit gauge', async () => {
      rateLimitMetrics.setRemaining('/api/users', 'GET', 50);

      const output = await metrics.getMetrics();

      expect(output).toContain('rate_limit_remaining');
    });

    it('should normalize endpoint paths with IDs', async () => {
      rateLimitMetrics.recordHit('/api/users/123', 'GET');
      rateLimitMetrics.recordHit('/api/users/456', 'GET');

      const output = await metrics.getMetrics();

      // Should normalize numeric IDs
      expect(output).toContain('/api/users/:id');
    });
  });

  describe('DatabaseMetrics', () => {
    let dbMetrics: DatabaseMetrics;

    beforeEach(() => {
      dbMetrics = new DatabaseMetrics({ metrics });
    });

    it('should update pool stats', async () => {
      dbMetrics.updatePoolStats({
        database: 'postgres',
        active: 5,
        idle: 10,
        max: 20,
        waiting: 2,
      });

      const output = await metrics.getMetrics();

      expect(output).toContain('database_pool_active_connections');
      expect(output).toContain('database_pool_idle_connections');
      expect(output).toContain('database_pool_max_connections');
      expect(output).toContain('database_pool_waiting_requests');
    });

    it('should record query duration', async () => {
      dbMetrics.observeQueryDuration('SELECT', 'users', 0.05, 'postgres');
      dbMetrics.observeQueryDuration('INSERT', 'orders', 0.15, 'postgres');

      const output = await metrics.getMetrics();

      expect(output).toContain('database_query_duration_seconds');
      expect(output).toContain('operation="SELECT"');
      expect(output).toContain('table="users"');
    });

    it('should record query counts', async () => {
      dbMetrics.recordQuery('SELECT', 'users', 'default', 'success');
      dbMetrics.recordQuery('SELECT', 'users', 'default', 'success');
      dbMetrics.recordQuery('INSERT', 'users', 'default', 'error');

      const output = await metrics.getMetrics();

      expect(output).toContain('database_queries_total');
      expect(output).toContain('status="success"');
      expect(output).toContain('status="error"');
    });

    it('should record query errors', async () => {
      dbMetrics.recordQueryError('INSERT', 'users', 'DuplicateKeyError', 'postgres');

      const output = await metrics.getMetrics();

      expect(output).toContain('database_query_errors_total');
      expect(output).toContain('error_type="DuplicateKeyError"');
    });

    it('should wrap function with metrics', async () => {
      const result = await dbMetrics.withMetrics(
        'SELECT',
        'users',
        async () => {
          return { id: 1, name: 'Test' };
        },
        'postgres',
      );

      expect(result).toEqual({ id: 1, name: 'Test' });

      const output = await metrics.getMetrics();
      expect(output).toContain('database_query_duration_seconds');
      expect(output).toContain('database_queries_total');
    });

    it('should record errors in withMetrics', async () => {
      await expect(
        dbMetrics.withMetrics(
          'INSERT',
          'users',
          async () => {
            throw new Error('Duplicate key');
          },
          'postgres',
        ),
      ).rejects.toThrow('Duplicate key');

      const output = await metrics.getMetrics();
      expect(output).toContain('database_query_errors_total');
    });

    it('should record MongoDB operations', async () => {
      dbMetrics.recordMongoOperation('find', 'users', 'mydb');
      dbMetrics.recordMongoOperation('insertOne', 'orders', 'mydb');

      const output = await metrics.getMetrics();

      expect(output).toContain('mongodb_operations_total');
      expect(output).toContain('operation="find"');
      expect(output).toContain('collection="users"');
    });
  });

  describe('BusinessMetrics', () => {
    let businessMetrics: BusinessMetrics;

    beforeEach(() => {
      businessMetrics = new BusinessMetrics({ metrics });
    });

    it('should record login attempts', async () => {
      businessMetrics.recordLoginAttempt('success', 'password');
      businessMetrics.recordLoginAttempt('success', 'oauth');
      businessMetrics.recordLoginAttempt('failure', 'password', 'invalid_credentials');

      const output = await metrics.getMetrics();

      expect(output).toContain('auth_login_attempts_total');
      expect(output).toContain('method="password"');
      expect(output).toContain('method="oauth"');
      expect(output).toContain('status="success"');
      expect(output).toContain('status="failure"');
    });

    it('should track active sessions', async () => {
      businessMetrics.setActiveSessions(100, 'web');
      businessMetrics.setActiveSessions(50, 'mobile');

      const output = await metrics.getMetrics();

      expect(output).toContain('auth_active_sessions');
      expect(output).toContain('session_type="web"');
      expect(output).toContain('session_type="mobile"');
    });

    it('should increment and decrement sessions', async () => {
      businessMetrics.setActiveSessions(10, 'web');
      businessMetrics.incrementSessions('web');
      businessMetrics.decrementSessions('web');

      const output = await metrics.getMetrics();
      expect(output).toContain('auth_active_sessions');
    });

    it('should record generic operations', async () => {
      businessMetrics.recordOperation('order_created', 'order', 'success');
      businessMetrics.recordOperation('payment_processed', 'payment', 'success');
      businessMetrics.recordOperation('payment_processed', 'payment', 'failure');

      const output = await metrics.getMetrics();

      expect(output).toContain('business_operations_total');
      expect(output).toContain('operation="order_created"');
      expect(output).toContain('operation="payment_processed"');
    });

    it('should record operation duration', async () => {
      businessMetrics.observeOperationDuration('checkout', 'order', 2.5);
      businessMetrics.observeOperationDuration('search', 'product', 0.1);

      const output = await metrics.getMetrics();

      expect(output).toContain('business_operation_duration_seconds');
    });

    it('should record payment metrics', async () => {
      businessMetrics.recordPayment('success', 'stripe', 'subscription');
      businessMetrics.recordPayment('failure', 'paypal', 'one-time');

      const output = await metrics.getMetrics();

      expect(output).toContain('payments_total');
      expect(output).toContain('provider="stripe"');
      expect(output).toContain('type="subscription"');
    });

    it('should record registrations', async () => {
      businessMetrics.recordRegistration('success', 'web');
      businessMetrics.recordRegistration('failure', 'mobile');

      const output = await metrics.getMetrics();

      expect(output).toContain('auth_registrations_total');
    });

    it('should wrap business logic with metrics', async () => {
      const result = await businessMetrics.withMetrics('create_order', 'order', async () => {
        return { orderId: 'ORD-123' };
      });

      expect(result).toEqual({ orderId: 'ORD-123' });

      const output = await metrics.getMetrics();
      expect(output).toContain('business_operation_duration_seconds');
      expect(output).toContain('business_operations_total');
    });
  });

  describe('QueueMetrics', () => {
    let queueMetrics: QueueMetrics;

    beforeEach(() => {
      queueMetrics = new QueueMetrics({ metrics });
    });

    it('should track pending messages', async () => {
      queueMetrics.setPendingMessages(50, 'email-queue', 'notifications');

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_messages_pending');
      expect(output).toContain('queue_name="email-queue"');
    });

    it('should record produced messages', async () => {
      queueMetrics.recordProduced('kafka', 'orders', 'success');
      queueMetrics.recordProduced('kafka', 'orders', 'success');
      queueMetrics.recordProducedBatch(10, 'kafka', 'events', 'success');

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_messages_produced_total');
    });

    it('should record consumed messages', async () => {
      queueMetrics.recordConsumed('rabbitmq', 'notifications', 'success');
      queueMetrics.recordConsumed('rabbitmq', 'notifications', 'failure');

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_messages_consumed_total');
      expect(output).toContain('status="success"');
      expect(output).toContain('status="failure"');
    });

    it('should record failed messages', async () => {
      queueMetrics.recordFailed('bull', 'email', 'ValidationError');
      queueMetrics.recordFailed('bull', 'email', 'TimeoutError');

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_messages_failed_total');
      expect(output).toContain('error_type="ValidationError"');
    });

    it('should track processing duration', async () => {
      const endTimer = queueMetrics.startProcessingTimer('kafka', 'orders');
      // Simulate some processing
      await new Promise((resolve) => setTimeout(resolve, 10));
      endTimer();

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_processing_duration_seconds');
    });

    it('should track consumer lag', async () => {
      queueMetrics.setConsumerLag(1000, 'kafka', 'orders', 'order-processor');

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_consumer_lag');
      expect(output).toContain('consumer_group="order-processor"');
    });

    it('should record DLQ messages', async () => {
      queueMetrics.recordDLQ('rabbitmq', 'payments', 'max_retries');

      const output = await metrics.getMetrics();

      expect(output).toContain('queue_dlq_messages_total');
      expect(output).toContain('reason="max_retries"');
    });

    it('should wrap message handler with metrics', async () => {
      const result = await queueMetrics.withMetrics('kafka', 'orders', async () => {
        return { processed: true };
      });

      expect(result).toEqual({ processed: true });

      const output = await metrics.getMetrics();
      expect(output).toContain('queue_messages_consumed_total');
      expect(output).toContain('queue_processing_duration_seconds');
    });

    it('should record failure in withMetrics', async () => {
      await expect(
        queueMetrics.withMetrics('kafka', 'orders', async () => {
          throw new Error('Processing failed');
        }),
      ).rejects.toThrow('Processing failed');

      const output = await metrics.getMetrics();
      expect(output).toContain('queue_messages_failed_total');
    });
  });

  describe('initializeAllExtendedMetrics', () => {
    it('should initialize all metric types', () => {
      const extendedMetrics = initializeAllExtendedMetrics({
        metrics,
        enableRateLimit: true,
        enableDatabase: true,
        enableBusiness: true,
        enableQueue: true,
      });

      expect(extendedMetrics.rateLimit).toBeInstanceOf(RateLimitMetrics);
      expect(extendedMetrics.database).toBeInstanceOf(DatabaseMetrics);
      expect(extendedMetrics.business).toBeInstanceOf(BusinessMetrics);
      expect(extendedMetrics.queue).toBeInstanceOf(QueueMetrics);
    });

    it('should skip disabled metrics', () => {
      const extendedMetrics = initializeAllExtendedMetrics({
        metrics,
        enableRateLimit: true,
        enableDatabase: false,
        enableBusiness: false,
        enableQueue: false,
      });

      expect(extendedMetrics.rateLimit).toBeInstanceOf(RateLimitMetrics);
      expect(extendedMetrics.database).toBeUndefined();
      expect(extendedMetrics.business).toBeUndefined();
      expect(extendedMetrics.queue).toBeUndefined();
    });
  });
});
