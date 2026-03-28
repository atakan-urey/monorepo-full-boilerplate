/**
 * CASL Permission System - Pure Functions
 *
 * Generic permission checking without @casl/ability dependency.
 * Mirrors shared-frontend/rbac/ability.types.ts but with generic subjects.
 */

/** Available permission actions */
export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'manage';

/** Generic permission subject - projects define their own subjects */
export type PermissionSubject = string;

/** Permission rule */
export interface PermissionRule {
  action: PermissionAction;
  subject: PermissionSubject;
  conditions?: Record<string, unknown>;
}

/**
 * Check if abilities include a specific action on a subject
 *
 * @example
 * ```typescript
 * const abilities: PermissionRule[] = [
 *   { action: 'read', subject: 'User' },
 *   { action: 'manage', subject: 'Post' },
 * ];
 *
 * can(abilities, 'read', 'User');    // true
 * can(abilities, 'delete', 'Post');  // true (manage includes all actions)
 * can(abilities, 'delete', 'User');  // false
 * ```
 */
export function can(
  abilities: PermissionRule[],
  action: PermissionAction,
  subject: PermissionSubject,
): boolean {
  return abilities.some((ability) => {
    // Check for "manage all" (superadmin)
    if (ability.action === 'manage' && ability.subject === 'all') {
      return true;
    }

    // Check for exact match
    if (ability.action === action && ability.subject === subject) {
      return true;
    }

    // Check for "manage" action on subject (manage includes all actions)
    if (ability.action === 'manage' && ability.subject === subject) {
      return true;
    }

    return false;
  });
}

/**
 * Check if abilities do NOT include a specific action on a subject
 */
export function cannot(
  abilities: PermissionRule[],
  action: PermissionAction,
  subject: PermissionSubject,
): boolean {
  return !can(abilities, action, subject);
}

/**
 * Check if abilities include "manage all" (superadmin)
 */
export function isSuperAdmin(abilities: PermissionRule[]): boolean {
  return abilities.some((ability) => ability.action === 'manage' && ability.subject === 'all');
}
