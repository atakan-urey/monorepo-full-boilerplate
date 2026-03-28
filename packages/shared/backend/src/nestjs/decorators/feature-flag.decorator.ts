/**
 * Feature Flag Decorator
 *
 * Marks a route handler or controller as requiring a specific feature flag
 * to be enabled. Used in conjunction with FeatureFlagGuard.
 *
 * @example
 * ```typescript
 * import { RequireFeature } from '@boilerplate/shared-backend/nestjs';
 *
 * @Controller('checkout')
 * export class CheckoutController {
 *   @RequireFeature('new-checkout')
 *   @Post()
 *   processCheckout() { ... }
 * }
 * ```
 */

import { SetMetadata } from '@nestjs/common';

export const FEATURE_FLAG_KEY = 'requiredFeature';

export const RequireFeature = (featureName: string) => SetMetadata(FEATURE_FLAG_KEY, featureName);
