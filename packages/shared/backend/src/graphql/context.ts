/**
 * GraphQL Context
 *
 * Request context builder for Apollo Server with authentication,
 * i18n, and request tracing support.
 *
 * @example
 * ```typescript
 * import { createContextFactory } from '@boilerplate/shared-backend/graphql';
 *
 * const contextFactory = createContextFactory({
 *   getUserFromToken: async (token) => {
 *     // Verify JWT and return user
 *     return verifyToken(token);
 *   },
 *   getTranslation: (locale) => (key, params) => {
 *     return i18n.t(key, { lng: locale, ...params });
 *   },
 * });
 *
 * const server = new ApolloServer({
 *   // ...
 *   context: contextFactory,
 * });
 * ```
 */

import { v4 as uuidv4 } from 'uuid';
import type { GraphQLContext, GraphQLUser, GraphQLContextFactory } from '@boilerplate/types';

// ============================================
// Types
// ============================================

/**
 * Express-like request
 */
interface ExpressRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: GraphQLUser;
  locale?: string;
  t?: (key: string, params?: Record<string, unknown>) => string;
  id?: string;
}

/**
 * Express-like response
 */
interface ExpressResponse {
  setHeader?: (name: string, value: string) => void;
}

/**
 * Context factory options
 */
export interface ContextFactoryOptions {
  /** Function to extract user from authorization token */
  getUserFromToken?: (token: string) => Promise<GraphQLUser | null>;
  /** Function to get translation function for locale */
  getTranslation?: (locale: string) => (key: string, params?: Record<string, unknown>) => string;
  /** Default locale */
  defaultLocale?: string;
  /** Header name for authorization */
  authHeader?: string;
  /** Header name for locale */
  localeHeader?: string;
  /** Header name for request ID */
  requestIdHeader?: string;
  /** Function to create data loaders */
  createLoaders?: (context: Partial<GraphQLContext>) => Record<string, unknown>;
  /** Function to get feature flags for user */
  getFeatureFlags?: (user?: GraphQLUser) => Promise<Record<string, boolean>>;
}

// ============================================
// Context Factory
// ============================================

/**
 * Create a context factory for Apollo Server
 */
export function createContextFactory(options: ContextFactoryOptions = {}): GraphQLContextFactory {
  const {
    getUserFromToken,
    getTranslation,
    defaultLocale = 'en',
    authHeader = 'authorization',
    localeHeader = 'accept-language',
    requestIdHeader = 'x-request-id',
    createLoaders,
    getFeatureFlags,
  } = options;

  return async ({ req, res }): Promise<GraphQLContext> => {
    const request = req as ExpressRequest;
    const response = res as ExpressResponse;

    // Extract request ID
    const requestId = (request.headers[requestIdHeader] as string) || request.id || uuidv4();

    // Set request ID header in response
    response?.setHeader?.('x-request-id', requestId);

    // Extract locale
    const acceptLanguage = request.headers[localeHeader] as string;
    const locale = request.locale || parseLocale(acceptLanguage) || defaultLocale;

    // Create translation function
    const t = getTranslation ? getTranslation(locale) : request.t || ((key: string) => key);

    // Extract user from token
    let user: GraphQLUser | undefined = request.user;

    if (!user && getUserFromToken) {
      const authHeaderValue = request.headers[authHeader] as string;
      if (authHeaderValue) {
        const token = authHeaderValue.startsWith('Bearer ')
          ? authHeaderValue.slice(7)
          : authHeaderValue;

        try {
          const extractedUser = await getUserFromToken(token);
          if (extractedUser) {
            user = extractedUser;
          }
        } catch {
          // Invalid token - user remains undefined
        }
      }
    }

    // Build base context with conditional spreading for optional properties
    const baseContext: Partial<GraphQLContext> = {
      ...(user !== undefined && { user }),
      locale,
      t,
      requestId,
      req,
      res,
    };

    // Create data loaders
    if (createLoaders) {
      baseContext.loaders = createLoaders(baseContext);
    }

    // Get feature flags
    if (getFeatureFlags) {
      baseContext.featureFlags = await getFeatureFlags(user);
    }

    return baseContext as GraphQLContext;
  };
}

/**
 * Parse locale from Accept-Language header
 */
function parseLocale(acceptLanguage?: string): string | null {
  if (!acceptLanguage) return null;

  // Simple parsing - take first language
  const match = acceptLanguage.match(/^([a-z]{2})(?:-[A-Z]{2})?/i);
  const languageCode = match?.[1];
  return languageCode ? languageCode.toLowerCase() : null;
}

// ============================================
// Context Helpers
// ============================================

/**
 * Get authenticated user from context (throws if not authenticated)
 */
export function requireAuth(context: GraphQLContext): GraphQLUser {
  if (!context.user) {
    throw new Error('Authentication required');
  }
  return context.user;
}

/**
 * Check if user has required role
 */
export function hasRole(context: GraphQLContext, role: string): boolean {
  return context.user?.role === role;
}

/**
 * Check if user has any of the required roles
 */
export function hasAnyRole(context: GraphQLContext, roles: string[]): boolean {
  if (!context.user?.role) return false;
  return roles.includes(context.user.role);
}

/**
 * Check if user has required permission
 */
export function hasPermission(context: GraphQLContext, permission: string): boolean {
  return context.user?.permissions?.includes(permission) ?? false;
}

/**
 * Check if user has all required permissions
 */
export function hasAllPermissions(context: GraphQLContext, permissions: string[]): boolean {
  if (!context.user?.permissions) return false;
  return permissions.every((p) => context.user!.permissions!.includes(p));
}

/**
 * Check if feature flag is enabled
 */
export function isFeatureEnabled(context: GraphQLContext, flag: string): boolean {
  return context.featureFlags?.[flag] ?? false;
}
