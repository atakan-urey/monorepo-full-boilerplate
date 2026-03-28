/**
 * Sensitive Pattern Detection
 *
 * Regex patterns to detect sensitive information in error messages.
 * Used by error sanitizer to remove internal details before sending to clients.
 *
 * @example
 * if (containsSensitiveInfo(errorMessage)) {
 *   return 'An error occurred';
 * }
 */

import type { SensitivePatternCategory, SensitivePatternMatch } from '@boilerplate/types';

// ============================================
// Pattern Definitions
// ============================================

/**
 * PostgreSQL error patterns
 */
export const POSTGRES_PATTERNS: RegExp[] = [
  // Unique constraint violations
  /duplicate key value violates unique constraint "([^"]+)"/i,
  /Key \([^)]+\)=\([^)]+\) already exists/i,

  // Foreign key violations
  /violates foreign key constraint "([^"]+)"/i,
  /Key \([^)]+\)=\([^)]+\) is not present in table "([^"]+)"/i,
  /Key \([^)]+\)=\([^)]+\) is still referenced from table "([^"]+)"/i,

  // Table/column errors
  /relation "([^"]+)" does not exist/i,
  /column "([^"]+)" of relation "([^"]+)"/i,
  /column "([^"]+)" does not exist/i,

  // Null constraint violations
  /null value in column "([^"]+)" violates not-null constraint/i,

  // Check constraint violations
  /violates check constraint "([^"]+)"/i,

  // Type casting errors
  /invalid input syntax for (type )?([a-z]+)/i,

  // Connection errors
  /connection to server at .+ failed/i,
  /FATAL: .+ authentication failed/i,

  // Query errors (potentially revealing structure)
  /syntax error at or near/i,
  /ERROR: .+ at character \d+/i,
];

/**
 * MongoDB error patterns
 */
export const MONGO_PATTERNS: RegExp[] = [
  // Duplicate key errors
  /E11000 duplicate key error (collection|index): ([^\s]+)/i,
  /insertDocument :: caused by :: .+ duplicate key error/i,

  // ObjectId errors
  /Cast to ObjectId failed for value "([^"]+)"/i,
  /Argument passed in must be a single String of 12 bytes/i,

  // Validation errors
  /validation failed: ([^,]+)/i,
  /Path `([^`]+)` is required/i,

  // Connection errors
  /MongoNetworkError/i,
  /MongoServerSelectionError/i,
  /connect ECONNREFUSED/i,

  // Schema errors
  /Schema hasn't been registered for model "([^"]+)"/i,
];

/**
 * MySQL error patterns
 */
export const MYSQL_PATTERNS: RegExp[] = [
  // Duplicate entry
  /Duplicate entry '([^']+)' for key '([^']+)'/i,

  // Foreign key constraint
  /Cannot (add|delete) or update a (child|parent) row: a foreign key constraint fails/i,

  // Table/column errors
  /Table '([^']+)' doesn't exist/i,
  /Unknown column '([^']+)'/i,

  // Connection errors
  /Access denied for user '([^']+)'@'([^']+)'/i,
  /Can't connect to MySQL server/i,
];

/**
 * Redis error patterns
 */
export const REDIS_PATTERNS: RegExp[] = [
  /NOAUTH Authentication required/i,
  /ERR invalid password/i,
  /WRONGTYPE Operation against a key holding the wrong kind of value/i,
  /Redis connection to .+ failed/i,
];

/**
 * File path patterns
 */
export const PATH_PATTERNS: RegExp[] = [
  // Unix paths
  /\/Users\/[^\s'"]+/g,
  /\/home\/[^\s'"]+/g,
  /\/var\/[^\s'"]+/g,
  /\/opt\/[^\s'"]+/g,
  /\/etc\/[^\s'"]+/g,
  /\/tmp\/[^\s'"]+/g,
  /\/app\/[^\s'"]+/g,
  /\/srv\/[^\s'"]+/g,

  // Windows paths
  /[A-Z]:\\[^\s'"]+/gi,

  // Docker/container paths
  /\/container\/[^\s'"]+/gi,
  /\/proc\/[^\s'"]+/g,

  // Node modules
  /node_modules\/[^\s'"]+/g,

  // Stack trace file references
  /at\s+[^\s]+\s+\([^)]+\)/g,
  /at\s+[^\s]+:[0-9]+:[0-9]+/g,
];

/**
 * Secret/credential patterns
 */
export const SECRET_PATTERNS: RegExp[] = [
  // JWT tokens
  /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi,
  /eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g,

  // API keys and secrets (common patterns)
  /api[_-]?key["\s:=]+["']?([A-Za-z0-9\-_]{20,})["']?/gi,
  /api[_-]?secret["\s:=]+["']?([A-Za-z0-9\-_]{20,})["']?/gi,
  /secret[_-]?key["\s:=]+["']?([A-Za-z0-9\-_]{20,})["']?/gi,

  // Password patterns
  /password["\s:=]+["']?[^"'\s]{4,}["']?/gi,
  /passwd["\s:=]+["']?[^"'\s]{4,}["']?/gi,

  // Private keys
  /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/i,
  /-----BEGIN CERTIFICATE-----/i,

  // AWS patterns
  /AKIA[A-Z0-9]{16}/g,
  /aws[_-]?secret[_-]?access[_-]?key["\s:=]+["']?[A-Za-z0-9/+=]{40}["']?/gi,

  // Connection strings
  /mongodb(\+srv)?:\/\/[^\s]+/gi,
  /postgres(ql)?:\/\/[^\s]+/gi,
  /mysql:\/\/[^\s]+/gi,
  /redis:\/\/[^\s]+/gi,
];

/**
 * Network/URL patterns
 */
export const NETWORK_PATTERNS: RegExp[] = [
  // Internal IPs
  /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/g,
  /\b(172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g,
  /\b(192\.168\.\d{1,3}\.\d{1,3})\b/g,
  /\b(127\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/g,

  // Internal hostnames
  /localhost(:\d+)?/gi,
  /\b[a-z0-9-]+\.internal\b/gi,
  /\b[a-z0-9-]+\.local\b/gi,
  /\b[a-z0-9-]+\.cluster\.local\b/gi,
];

/**
 * Stack trace patterns
 */
export const STACK_PATTERNS: RegExp[] = [
  // Generic stack trace indicators
  /^\s+at\s+.+$/gm,
  /Error:\s*\n\s+at/g,
  /^\s*at\s+Object\./gm,
  /^\s*at\s+Module\./gm,
  /^\s*at\s+Function\./gm,
  /^\s*at\s+async\s+/gm,

  // Node.js internal
  /at\s+(internal\/|node:|events\.js|_http)/g,

  // Process/runtime info
  /process\.nextTick/g,
  /Promise\.then/g,
  /Generator\.next/g,
];

// ============================================
// Pattern Registry
// ============================================

export const SENSITIVE_PATTERNS: Record<SensitivePatternCategory, RegExp[]> = {
  postgres: POSTGRES_PATTERNS,
  mongo: MONGO_PATTERNS,
  mysql: MYSQL_PATTERNS,
  redis: REDIS_PATTERNS,
  paths: PATH_PATTERNS,
  secrets: SECRET_PATTERNS,
  network: NETWORK_PATTERNS,
  stack: STACK_PATTERNS,
};

/**
 * High severity categories that indicate serious security issues
 */
export const HIGH_SEVERITY_CATEGORIES: SensitivePatternCategory[] = [
  'secrets',
  'postgres',
  'mongo',
  'mysql',
  'redis',
];

// ============================================
// Detection Functions
// ============================================

/**
 * Check if a message contains any sensitive information
 */
export function containsSensitiveInfo(message: string): boolean {
  if (!message || typeof message !== 'string') {
    return false;
  }

  for (const patterns of Object.values(SENSITIVE_PATTERNS)) {
    for (const pattern of patterns) {
      // Reset lastIndex for global patterns
      pattern.lastIndex = 0;
      if (pattern.test(message)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Get the category of sensitive pattern that matched
 */
export function getSensitivePatternCategory(message: string): SensitivePatternCategory | null {
  if (!message || typeof message !== 'string') {
    return null;
  }

  for (const [category, patterns] of Object.entries(SENSITIVE_PATTERNS)) {
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      if (pattern.test(message)) {
        return category as SensitivePatternCategory;
      }
    }
  }

  return null;
}

/**
 * Get all sensitive pattern matches in a message
 */
export function findAllSensitivePatterns(message: string): SensitivePatternMatch[] {
  if (!message || typeof message !== 'string') {
    return [];
  }

  const matches: SensitivePatternMatch[] = [];

  for (const [category, patterns] of Object.entries(SENSITIVE_PATTERNS)) {
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      if (pattern.test(message)) {
        matches.push({
          category: category as SensitivePatternCategory,
          pattern: pattern.source,
          isHighSeverity: HIGH_SEVERITY_CATEGORIES.includes(category as SensitivePatternCategory),
        });
      }
    }
  }

  return matches;
}

/**
 * Check if a message contains high-severity sensitive information
 */
export function containsHighSeveritySensitiveInfo(message: string): boolean {
  if (!message || typeof message !== 'string') {
    return false;
  }

  for (const category of HIGH_SEVERITY_CATEGORIES) {
    const patterns = SENSITIVE_PATTERNS[category];
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      if (pattern.test(message)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Remove sensitive information from a message (best-effort sanitization)
 * Note: This is a defense layer, but primary sanitization should use generic messages
 */
export function removeSensitivePatterns(message: string): string {
  if (!message || typeof message !== 'string') {
    return message;
  }

  let sanitized = message;

  // Remove stack traces first (they often contain other sensitive info)
  for (const pattern of STACK_PATTERNS) {
    pattern.lastIndex = 0;
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }

  // Remove paths
  for (const pattern of PATH_PATTERNS) {
    pattern.lastIndex = 0;
    sanitized = sanitized.replace(pattern, '[PATH]');
  }

  // Remove secrets
  for (const pattern of SECRET_PATTERNS) {
    pattern.lastIndex = 0;
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }

  // Remove network info
  for (const pattern of NETWORK_PATTERNS) {
    pattern.lastIndex = 0;
    sanitized = sanitized.replace(pattern, '[INTERNAL]');
  }

  // Clean up multiple [REDACTED] in a row
  sanitized = sanitized.replace(/(\[REDACTED\]\s*)+/g, '[REDACTED] ');

  // Trim and clean up whitespace
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  return sanitized;
}
