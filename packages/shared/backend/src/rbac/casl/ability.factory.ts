/**
 * CASL Ability Factory
 *
 * Builds CASL ability rules from administrator's role permissions
 * Works with both TypeORM and Mongoose entities
 */

import { Ability, AbilityBuilder, AbilityClass, ExtractSubjectType } from '@casl/ability';
import type {
  AppAbility,
  PermissionAction,
  PermissionSubject,
  PermissionRule,
} from './ability.types';

/**
 * Ability class constructor
 */
export const AppAbilityClass = Ability as AbilityClass<AppAbility>;

/**
 * Administrator interface for ability building
 * Both TypeORM and Mongoose entities should conform to this
 */
export interface AdministratorWithRole {
  id: string;
  role?: {
    id: string;
    name: string;
    isSystem?: boolean;
    permissions?: Array<{
      action: PermissionAction | string;
      subject: PermissionSubject | string;
      conditions?: Record<string, unknown> | null;
    }>;
  } | null;
}

/**
 * Factory class for building CASL abilities from database permissions
 */
export class AbilityFactory {
  /**
   * Build ability for an administrator based on their role's permissions
   * @param admin - Administrator with role and permissions loaded
   * @returns CASL Ability instance
   */
  static createForAdmin(admin: AdministratorWithRole): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(AppAbilityClass);

    if (!admin.role || !admin.role.permissions) {
      // No permissions - return empty ability
      return build({
        detectSubjectType: (item) => item as ExtractSubjectType<PermissionSubject>,
      });
    }

    // Check for SuperAdmin with "manage all" permission
    const hasSuperPermission = admin.role.permissions.some(
      (p) => p.action === 'manage' && p.subject === 'all',
    );

    if (hasSuperPermission) {
      // SuperAdmin can do everything
      can('manage', 'all');
    } else {
      // Build abilities from role permissions
      for (const permission of admin.role.permissions) {
        if (permission.conditions) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (can as any)(
            permission.action as PermissionAction,
            permission.subject as PermissionSubject,
            permission.conditions,
          );
        } else {
          can(permission.action as PermissionAction, permission.subject as PermissionSubject);
        }
      }
    }

    return build({
      detectSubjectType: (item) => item as ExtractSubjectType<PermissionSubject>,
    });
  }

  /**
   * Create ability from array of permission rules
   * @param permissions - Array of permission rules
   * @returns CASL Ability instance
   */
  static createFromPermissions(permissions: PermissionRule[]): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(AppAbilityClass);

    // Check for SuperAdmin permission
    const hasSuperPermission = permissions.some(
      (p) => p.action === 'manage' && p.subject === 'all',
    );

    if (hasSuperPermission) {
      can('manage', 'all');
    } else {
      for (const permission of permissions) {
        if (permission.conditions) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (can as any)(permission.action, permission.subject, permission.conditions);
        } else {
          can(permission.action, permission.subject);
        }
      }
    }

    return build({
      detectSubjectType: (item) => item as ExtractSubjectType<PermissionSubject>,
    });
  }

  /**
   * Create an empty ability (no permissions)
   * Used for unauthenticated requests
   */
  static createEmpty(): AppAbility {
    const { build } = new AbilityBuilder<AppAbility>(AppAbilityClass);
    return build({
      detectSubjectType: (item) => item as ExtractSubjectType<PermissionSubject>,
    });
  }

  /**
   * Convert ability rules to JSON for client-side CASL
   * @param ability - CASL Ability instance
   * @returns JSON-serializable rules array
   */
  static toJSON(ability: AppAbility): PermissionRule[] {
    return ability.rules.map((rule) => ({
      action: rule.action as PermissionAction,
      subject: rule.subject as PermissionSubject,
      ...(rule.conditions && { conditions: rule.conditions as Record<string, unknown> }),
    }));
  }

  /**
   * Check if ability has SuperAdmin permission
   * @param ability - CASL Ability instance
   * @returns boolean
   */
  static isSuperAdmin(ability: AppAbility): boolean {
    return ability.can('manage', 'all');
  }
}
