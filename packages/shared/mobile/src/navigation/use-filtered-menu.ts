/**
 * Permission-based Menu Filtering
 *
 * Filters menu items based on user abilities.
 * Mirrors shared-frontend/rbac/navigation.ts filterNavItems logic.
 */

import { useMemo } from 'react';
import { useAbilityStore } from '../permissions/use-ability';
import { can } from '../permissions/ability';
import type { PermissionRule } from '../permissions/ability';
import type { MobileMenuItem } from './menu-config';

/**
 * Filter menu items based on permission rules (pure function)
 *
 * @example
 * ```typescript
 * const abilities: PermissionRule[] = [
 *   { action: 'read', subject: 'Dashboard' },
 *   { action: 'read', subject: 'User' },
 * ];
 *
 * const filtered = filterMenuItems(menuItems, abilities);
 * ```
 */
export function filterMenuItems(
  items: MobileMenuItem[],
  abilities: PermissionRule[],
): MobileMenuItem[] {
  return items
    .filter((item) => {
      // Check SuperAdmin only
      if (item.superAdminOnly) {
        const isAdmin = abilities.some((a) => a.action === 'manage' && a.subject === 'all');
        if (!isAdmin) return false;
      }

      // Check single permission
      if (item.permission) {
        if (!can(abilities, item.permission.action, item.permission.subject)) {
          return false;
        }
      }

      // Check any permission
      if (item.anyPermission) {
        const hasAny = item.anyPermission.some((perm) => can(abilities, perm.action, perm.subject));
        if (!hasAny) return false;
      }

      return true;
    })
    .map((item) => {
      const filteredChildren = item.children
        ? filterMenuItems(item.children, abilities)
        : undefined;

      const { children: _originalChildren, ...rest } = item;
      return {
        ...rest,
        ...(filteredChildren && filteredChildren.length > 0 && { children: filteredChildren }),
      };
    })
    .filter((item) => {
      // Remove section headers with no children after filtering
      if (item.isSection && !item.children?.length) {
        return false;
      }
      return true;
    });
}

/**
 * Hook to filter menu items based on current user abilities
 *
 * @example
 * ```tsx
 * function DrawerMenu() {
 *   const items = useFilteredMenu(menuConfig);
 *
 *   return (
 *     <FlatList
 *       data={items}
 *       renderItem={({ item }) => <DrawerItem item={item} />}
 *     />
 *   );
 * }
 * ```
 */
export function useFilteredMenu(items: MobileMenuItem[]): MobileMenuItem[] {
  const abilities = useAbilityStore((s) => s.abilities);

  return useMemo(() => filterMenuItems(items, abilities), [items, abilities]);
}
