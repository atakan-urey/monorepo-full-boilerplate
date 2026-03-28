/**
 * Navigation Utils
 *
 * Filter navigation items based on permissions.
 */

import type { PermissionAction, PermissionSubject, PermissionRule } from './ability.types';
import { can } from './ability.types';

/**
 * Navigation item with permission requirements
 */
export interface NavItem {
  /** Unique identifier */
  key: string;
  /** Display title */
  title: string;
  /** Route path */
  path: string;
  /** Icon name or component key */
  icon?: string;
  /** Required permission (optional) */
  permission?: {
    action: PermissionAction;
    subject: PermissionSubject;
  };
  /** Any of these permissions (optional) */
  anyPermission?: Array<{
    action: PermissionAction;
    subject: PermissionSubject;
  }>;
  /** Nested items */
  children?: NavItem[];
  /** Badge count or text */
  badge?: string | number;
  /** Is SuperAdmin only */
  superAdminOnly?: boolean;
}

/**
 * Filter navigation items based on abilities
 *
 * @example
 * const navItems: NavItem[] = [
 *   {
 *     key: "dashboard",
 *     title: "Dashboard",
 *     path: "/dashboard",
 *     icon: "home",
 *     permission: { action: "read", subject: "Dashboard" },
 *   },
 *   {
 *     key: "users",
 *     title: "Users",
 *     path: "/users",
 *     icon: "users",
 *     permission: { action: "read", subject: "User" },
 *     children: [
 *       {
 *         key: "users-list",
 *         title: "All Users",
 *         path: "/users",
 *         permission: { action: "read", subject: "User" },
 *       },
 *       {
 *         key: "users-create",
 *         title: "Add User",
 *         path: "/users/create",
 *         permission: { action: "create", subject: "User" },
 *       },
 *     ],
 *   },
 * ];
 *
 * const filteredNav = filterNavItems(navItems, abilities);
 */
export function filterNavItems(items: NavItem[], abilities: PermissionRule[]): NavItem[] {
  return (
    items
      .filter((item) => {
        // Check SuperAdmin only
        if (item.superAdminOnly) {
          const isSuperAdmin = abilities.some((a) => a.action === 'manage' && a.subject === 'all');
          if (!isSuperAdmin) return false;
        }

        // Check single permission
        if (item.permission) {
          if (!can(abilities, item.permission.action, item.permission.subject)) {
            return false;
          }
        }

        // Check any permission
        if (item.anyPermission) {
          const hasAny = item.anyPermission.some((perm) =>
            can(abilities, perm.action, perm.subject),
          );
          if (!hasAny) return false;
        }

        return true;
      })
      .map((item) => {
        const filteredChildren = item.children
          ? filterNavItems(item.children, abilities)
          : undefined;
        // Destructure to omit original children, then conditionally add filtered ones
        const { children: _originalChildren, ...rest } = item;
        return {
          ...rest,
          ...(filteredChildren && filteredChildren.length > 0 && { children: filteredChildren }),
        };
      })
      // Remove items with empty children array after filtering
      .filter((item) => {
        if (item.children && item.children.length === 0) {
          // Only remove if original had children
          return false;
        }
        return true;
      })
  );
}

/**
 * Get first accessible route from navigation
 * Useful for redirecting after login
 */
export function getFirstAccessibleRoute(
  items: NavItem[],
  abilities: PermissionRule[],
): string | null {
  const filtered = filterNavItems(items, abilities);

  if (filtered.length === 0) return null;

  const firstItem = filtered[0];
  if (!firstItem) return null;

  // If has children, return first child's path
  if (firstItem.children && firstItem.children.length > 0) {
    const firstChild = firstItem.children[0];
    return firstChild ? firstChild.path : firstItem.path;
  }

  return firstItem.path;
}

/**
 * Check if route is accessible
 */
export function isRouteAccessible(
  path: string,
  items: NavItem[],
  abilities: PermissionRule[],
): boolean {
  const findItem = (navItems: NavItem[]): NavItem | undefined => {
    for (const item of navItems) {
      if (item.path === path) return item;
      if (item.children) {
        const found = findItem(item.children);
        if (found) return found;
      }
    }
    return undefined;
  };

  const item = findItem(items);
  if (!item) return true; // Route not in nav, allow access

  // Check permission
  if (item.permission) {
    return can(abilities, item.permission.action, item.permission.subject);
  }

  if (item.anyPermission) {
    return item.anyPermission.some((perm) => can(abilities, perm.action, perm.subject));
  }

  if (item.superAdminOnly) {
    return abilities.some((a) => a.action === 'manage' && a.subject === 'all');
  }

  return true;
}
