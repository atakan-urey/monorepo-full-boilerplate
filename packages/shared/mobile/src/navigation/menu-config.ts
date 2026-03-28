/**
 * Mobile Menu Configuration Types
 *
 * Type-safe menu item definitions with permission support.
 * Used with useFilteredMenu for permission-based menu filtering.
 */

import type { PermissionAction, PermissionSubject } from '../permissions/ability';

/**
 * Mobile menu item definition
 *
 * @example
 * ```typescript
 * const menuItems: MobileMenuItem[] = [
 *   {
 *     id: 'dashboard',
 *     title: 'Dashboard',
 *     titleKey: 'nav.dashboard',
 *     icon: 'home',
 *     route: 'Dashboard',
 *     permission: { action: 'read', subject: 'Dashboard' },
 *   },
 *   {
 *     id: 'users',
 *     title: 'Users',
 *     isSection: true,
 *     children: [
 *       { id: 'user-list', title: 'All Users', route: 'UserList', permission: { action: 'read', subject: 'User' } },
 *       { id: 'user-create', title: 'Add User', route: 'UserCreate', permission: { action: 'create', subject: 'User' } },
 *     ],
 *   },
 *   {
 *     id: 'settings',
 *     title: 'Settings',
 *     icon: 'settings',
 *     route: 'Settings',
 *     superAdminOnly: true,
 *   },
 * ];
 * ```
 */
export interface MobileMenuItem {
  /** Unique identifier */
  id: string;
  /** Display title */
  title: string;
  /** i18n translation key (optional, used by app for localization) */
  titleKey?: string;
  /** Icon name (string for icon libraries like Ionicons, MaterialIcons) */
  icon?: string;
  /** Navigation route name */
  route?: string;
  /** Required single permission */
  permission?: {
    action: PermissionAction;
    subject: PermissionSubject;
  };
  /** Any of these permissions grants access */
  anyPermission?: Array<{
    action: PermissionAction;
    subject: PermissionSubject;
  }>;
  /** Only visible to superadmins */
  superAdminOnly?: boolean;
  /** Render as section header */
  isSection?: boolean;
  /** Badge count or label */
  badge?: string | number;
  /** Nested menu items */
  children?: MobileMenuItem[];
  /** Disabled state */
  disabled?: boolean;
  /** Show divider after this item */
  dividerAfter?: boolean;
}
