/**
 * MFA Decorator
 *
 * Marks a route handler or controller as requiring MFA verification.
 * Used in conjunction with MfaGuard.
 *
 * @example
 * ```typescript
 * import { RequireMfa } from '@boilerplate/shared-backend/nestjs';
 *
 * @Controller('settings')
 * export class SettingsController {
 *   @RequireMfa()
 *   @Patch('password')
 *   changePassword() { ... }
 * }
 * ```
 */

import { SetMetadata } from '@nestjs/common';

export const REQUIRE_MFA_KEY = 'requireMfa';

export const RequireMfa = () => SetMetadata(REQUIRE_MFA_KEY, true);
