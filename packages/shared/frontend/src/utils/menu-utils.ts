/**
 * Menu Utilities
 *
 * Active state detection and tree building for navigation menus.
 * Complements the RBAC `filterNavItems` in rbac/navigation.ts.
 */

import type { NavItem } from '../rbac/navigation';

/**
 * Check if a menu item should be marked as active based on the current URL path.
 *
 * @param itemPath - The menu item's route path
 * @param currentPath - The current URL pathname
 * @param exactMatch - If true, requires exact match. If false, allows prefix match. Default: false.
 */
export function isMenuItemActive(
  itemPath: string,
  currentPath: string,
  exactMatch = false,
): boolean {
  if (exactMatch) {
    return normalizePath(itemPath) === normalizePath(currentPath);
  }

  const normalized = normalizePath(itemPath);
  const current = normalizePath(currentPath);

  // Root path should only match exactly
  if (normalized === '/') return current === '/';

  return current === normalized || current.startsWith(normalized + '/');
}

/**
 * Find the chain of parent keys leading to the active item.
 * Useful for expanding/highlighting parent menu sections.
 *
 * @returns Array of keys from root to active item (e.g. ['users', 'users-list'])
 */
export function getActiveParentChain(items: NavItem[], currentPath: string): string[] {
  const chain: string[] = [];

  function findActive(navItems: NavItem[], parents: string[]): boolean {
    for (const item of navItems) {
      const currentParents = [...parents, item.key];

      if (isMenuItemActive(item.path, currentPath)) {
        chain.push(...currentParents);
        return true;
      }

      if (item.children && findActive(item.children, currentParents)) {
        return true;
      }
    }
    return false;
  }

  findActive(items, []);
  return chain;
}

/**
 * Build a nested tree from a flat list of items.
 * Items with `parentKey` are nested under their parent.
 *
 * @example
 * const flat = [
 *   { key: 'dashboard', title: 'Dashboard', path: '/' },
 *   { key: 'users', title: 'Users', path: '/users' },
 *   { key: 'users-list', title: 'All Users', path: '/users', parentKey: 'users' },
 * ];
 * const tree = buildMenuTree(flat);
 * // Result: [{ key: 'dashboard', ... }, { key: 'users', ..., children: [{ key: 'users-list', ... }] }]
 */
export function buildMenuTree<T extends { key: string; parentKey?: string; children?: T[] }>(
  items: T[],
): T[] {
  const map = new Map<string, T & { children?: T[] }>();
  const roots: T[] = [];

  // First pass: index all items
  for (const item of items) {
    map.set(item.key, { ...item, children: [] });
  }

  // Second pass: build tree
  for (const item of items) {
    const node = map.get(item.key)!;
    if (item.parentKey) {
      const parent = map.get(item.parentKey);
      if (parent) {
        parent.children!.push(node);
      } else {
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  }

  // Clean up empty children arrays
  for (const [, node] of map) {
    if (node.children && node.children.length === 0) {
      delete node.children;
    }
  }

  return roots;
}

function normalizePath(path: string): string {
  // Remove trailing slash (except for root)
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}
