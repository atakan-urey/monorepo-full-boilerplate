/**
 * Feature Flag Guard (NestJS)
 *
 * NestJS port of the Express requireFeatureFlag middleware.
 * Checks if the required feature flag is enabled before allowing access
 * to the route. Feature flag name is read from @RequireFeature() metadata.
 *
 * Uses the framework-agnostic FeatureFlagService for flag evaluation
 * including percentage rollouts, targeting rules, and allowlists/blocklists.
 *
 * @example
 * ```typescript
 * import { FeatureFlagGuard, RequireFeature } from '@boilerplate/shared-backend/nestjs';
 *
 * @UseGuards(FeatureFlagGuard)
 * @Controller('checkout')
 * export class CheckoutController {
 *   @RequireFeature('new-checkout')
 *   @Post()
 *   processCheckout() { ... }
 * }
 * ```
 */

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FEATURE_FLAG_KEY } from '../decorators/feature-flag.decorator';
import type {
  FeatureFlagService,
  FeatureFlagContext,
} from '../../feature-flags/feature-flag.service';

/**
 * Injection token for the FeatureFlagService instance
 */
export const FEATURE_FLAG_SERVICE_TOKEN = 'FEATURE_FLAG_SERVICE';

/**
 * Optional callback to extract user context from request for flag evaluation
 */
export type GetUserContextFn = (request: Record<string, unknown>) => FeatureFlagContext;

/**
 * Injection token for the user context extractor function
 */
export const FEATURE_FLAG_USER_CONTEXT_TOKEN = 'FEATURE_FLAG_USER_CONTEXT';

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(FEATURE_FLAG_SERVICE_TOKEN)
    private readonly featureFlagService: FeatureFlagService,
    @Optional()
    @Inject(FEATURE_FLAG_USER_CONTEXT_TOKEN)
    private readonly getUserContext?: GetUserContextFn,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Read feature flag name from @RequireFeature() metadata
    const requiredFeature = this.reflector.getAllAndOverride<string | undefined>(FEATURE_FLAG_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no feature flag is required, allow access
    if (!requiredFeature) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Record<string, unknown>>();

    // Build feature flag evaluation context
    const flagContext = this.buildContext(request);

    // Evaluate the feature flag
    const isEnabled = await this.featureFlagService.isEnabled(requiredFeature, flagContext);

    if (!isEnabled) {
      throw new ForbiddenException({
        code: 'FEATURE_NOT_AVAILABLE',
        message: 'Feature not available',
        feature: requiredFeature,
      });
    }

    return true;
  }

  /**
   * Build feature flag context from the request
   */
  private buildContext(request: Record<string, unknown>): FeatureFlagContext {
    // Use custom extractor if provided
    if (this.getUserContext) {
      const context = this.getUserContext(request);
      return {
        ...context,
        ...(process.env['NODE_ENV'] !== undefined && {
          environment: process.env['NODE_ENV'],
        }),
      };
    }

    // Default: extract userId from request.user
    const user = request['user'] as { id?: string; userId?: string } | undefined;
    const userId = user?.id ?? user?.userId;

    return {
      ...(userId !== undefined && { userId }),
      ...(process.env['NODE_ENV'] !== undefined && {
        environment: process.env['NODE_ENV'],
      }),
    };
  }
}
