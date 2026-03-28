/**
 * Pact Configuration
 * Shared settings for contract testing
 */

import path from 'path';

export const pactConfig = {
  // Consumer name (frontend/mobile app)
  consumer: process.env.PACT_CONSUMER || 'WebApp',

  // Provider name (backend service)
  provider: process.env.PACT_PROVIDER || 'ApiService',

  // Directory to store pact files
  pactDir: path.resolve(__dirname, './pacts'),

  // Pact Broker settings
  broker: {
    url: process.env.PACT_BROKER_URL || 'https://your-pact-broker.pactflow.io',
    token: process.env.PACT_BROKER_TOKEN,
  },

  // Logging
  logLevel: (process.env.PACT_LOG_LEVEL as 'trace' | 'debug' | 'info' | 'warn' | 'error') || 'warn',

  // Provider states endpoint
  providerStatesUrl:
    process.env.PACT_PROVIDER_STATES_URL || 'http://localhost:3000/_pact/provider-states',
};

/**
 * Matchers for flexible contract assertions
 */
export {
  like,
  eachLike,
  term,
  integer,
  decimal,
  boolean,
  string,
  uuid,
  iso8601DateTime,
} from '@pact-foundation/pact';

/**
 * Common response structures
 */
export const commonResponses = {
  // Pagination response
  paginatedResponse: <T>(itemMatcher: T) => ({
    data: eachLike(itemMatcher),
    total: integer(100),
    page: integer(1),
    limit: integer(10),
    totalPages: integer(10),
  }),

  // Error response
  errorResponse: {
    success: boolean(false),
    error: {
      code: string('ERROR_CODE'),
      message: string('Error message'),
    },
  },

  // Success response wrapper
  successResponse: <T>(dataMatcher: T) => ({
    success: boolean(true),
    data: dataMatcher,
  }),
};

/**
 * Common request headers
 */
export const commonHeaders = {
  json: {
    'Content-Type': 'application/json',
  },
  authenticated: (token: string = 'Bearer test-token') => ({
    'Content-Type': 'application/json',
    Authorization: token,
  }),
};

// Re-export from config
import { like, eachLike, integer, boolean, string } from '@pact-foundation/pact';
