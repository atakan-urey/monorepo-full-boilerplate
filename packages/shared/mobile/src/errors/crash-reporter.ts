/**
 * Mobile Crash Reporter
 *
 * Optional Sentry integration for crash reporting.
 * Requires @sentry/react-native to be installed.
 *
 * @example
 * // In app entry point
 * import { initCrashReporter, reportError, setUserContext } from '@boilerplate/shared-mobile/errors';
 *
 * initCrashReporter({
 *   dsn: process.env.SENTRY_DSN,
 *   environment: 'production',
 *   enabled: !__DEV__,
 * });
 *
 * // After login
 * setUserContext({ id: user.id, role: user.role });
 *
 * // Manual error reporting
 * try {
 *   await riskyOperation();
 * } catch (error) {
 *   reportError(error, { operation: 'riskyOperation' });
 * }
 */

import type { CrashReporterConfig, CrashReporterUserContext } from '@boilerplate/types';

// ============================================
// Types
// ============================================

interface SentryModule {
  init: (config: Record<string, unknown>) => void;
  captureException: (error: unknown, context?: Record<string, unknown>) => void;
  captureMessage: (message: string, level?: string) => void;
  setUser: (user: Record<string, unknown> | null) => void;
  setContext: (name: string, context: Record<string, unknown>) => void;
  setTag: (key: string, value: string) => void;
  addBreadcrumb: (breadcrumb: Record<string, unknown>) => void;
}

// ============================================
// State
// ============================================

let Sentry: SentryModule | null = null;
let isInitialized = false;

// ============================================
// Initialization
// ============================================

/**
 * Initialize crash reporting
 *
 * @example
 * initCrashReporter({
 *   dsn: 'https://xxx@sentry.io/xxx',
 *   environment: 'production',
 *   enabled: !__DEV__,
 *   tracesSampleRate: 0.2,
 * });
 */
export async function initCrashReporter(config: CrashReporterConfig): Promise<void> {
  // Skip if disabled or already initialized
  if (config.enabled === false || isInitialized) {
    return;
  }

  try {
    // Dynamic import to make Sentry optional
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SentryModule = require('@sentry/react-native') as SentryModule;
    Sentry = SentryModule;

    Sentry.init({
      dsn: config.dsn,
      environment: config.environment,
      debug: config.debug ?? false,
      release: config.release,
      dist: config.dist,
      tracesSampleRate: config.tracesSampleRate ?? 0.1,
      // Security: Don't send PII
      beforeSend: (event: Record<string, unknown>) => {
        // Remove potentially sensitive data
        const user = event['user'] as Record<string, unknown> | undefined;
        if (user) {
          delete user['email'];
          delete user['ip_address'];
          delete user['username'];
        }
        return event;
      },
    });

    isInitialized = true;
  } catch {
    // Sentry not installed, silently skip
    if (process.env['NODE_ENV'] === 'development') {
      console.warn('Crash reporter: @sentry/react-native not installed. Crash reporting disabled.');
    }
  }
}

// ============================================
// Error Reporting
// ============================================

/**
 * Report an error to crash reporting service
 *
 * @example
 * try {
 *   await api.delete('/user/account');
 * } catch (error) {
 *   reportError(error, { action: 'deleteAccount', userId: user.id });
 * }
 */
export function reportError(error: Error | unknown, context?: Record<string, unknown>): void {
  if (!Sentry || !isInitialized) {
    // Fallback to console in development
    if (process.env['NODE_ENV'] === 'development') {
      console.error('Crash reporter (not initialized):', error, context);
    }
    return;
  }

  // Sanitize context before sending
  const safeContext = context ? sanitizeContext(context) : undefined;

  Sentry.captureException(error, safeContext ? { extra: safeContext } : undefined);
}

/**
 * Report a message (non-error)
 */
export function reportMessage(message: string, level: 'info' | 'warning' | 'error' = 'info'): void {
  if (!Sentry || !isInitialized) {
    return;
  }

  Sentry.captureMessage(message, level);
}

// ============================================
// User Context
// ============================================

/**
 * Set user context for crash reports
 * Only includes non-PII data (id, role, segment)
 *
 * @example
 * setUserContext({ id: user.id, role: user.role });
 */
export function setUserContext(user: CrashReporterUserContext): void {
  if (!Sentry || !isInitialized) {
    return;
  }

  // Only send safe user data (no PII)
  Sentry.setUser({
    id: user.id,
    role: user.role,
    segment: user.segment,
  });
}

/**
 * Clear user context (on logout)
 */
export function clearUserContext(): void {
  if (!Sentry || !isInitialized) {
    return;
  }

  Sentry.setUser(null);
}

// ============================================
// Context & Tags
// ============================================

/**
 * Set additional context for crash reports
 *
 * @example
 * setContext('device', { model: 'iPhone 14', osVersion: '16.0' });
 */
export function setContext(name: string, context: Record<string, unknown>): void {
  if (!Sentry || !isInitialized) {
    return;
  }

  Sentry.setContext(name, sanitizeContext(context));
}

/**
 * Set a tag for filtering crash reports
 *
 * @example
 * setTag('feature', 'checkout');
 */
export function setTag(key: string, value: string): void {
  if (!Sentry || !isInitialized) {
    return;
  }

  Sentry.setTag(key, value);
}

// ============================================
// Breadcrumbs
// ============================================

/**
 * Add a breadcrumb for debugging
 *
 * @example
 * addBreadcrumb({
 *   category: 'navigation',
 *   message: 'User navigated to checkout',
 *   level: 'info',
 * });
 */
export function addBreadcrumb(breadcrumb: {
  category?: string;
  message?: string;
  level?: 'debug' | 'info' | 'warning' | 'error';
  data?: Record<string, unknown>;
}): void {
  if (!Sentry || !isInitialized) {
    return;
  }

  Sentry.addBreadcrumb({
    ...breadcrumb,
    data: breadcrumb.data ? sanitizeContext(breadcrumb.data) : undefined,
  });
}

// ============================================
// Helpers
// ============================================

/**
 * Check if crash reporter is initialized
 */
export function isCrashReporterInitialized(): boolean {
  return isInitialized;
}

/**
 * Sanitize context data before sending to Sentry
 * Removes potentially sensitive values
 */
function sanitizeContext(context: Record<string, unknown>): Record<string, unknown> {
  const sensitiveKeys = [
    'password',
    'token',
    'accessToken',
    'refreshToken',
    'apiKey',
    'secret',
    'authorization',
    'cookie',
    'creditCard',
    'ssn',
    'phone',
    'email',
  ];

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(context)) {
    const lowerKey = key.toLowerCase();

    // Skip sensitive keys
    if (sensitiveKeys.some((sensitive) => lowerKey.includes(sensitive))) {
      sanitized[key] = '[REDACTED]';
      continue;
    }

    // Recursively sanitize nested objects
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key] = sanitizeContext(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}
