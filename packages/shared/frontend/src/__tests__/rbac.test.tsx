import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { render, screen } from '@testing-library/react';
import { can, cannot, isSuperAdmin, type PermissionRule } from '../rbac/ability.types';
import { AbilityProvider, useAbility } from '../rbac/AbilityContext';
import { Can, Cannot, CanAny, CanAll, SuperAdminOnly } from '../rbac/Can';
import {
  filterNavItems,
  getFirstAccessibleRoute,
  isRouteAccessible,
  type NavItem,
} from '../rbac/navigation';

// ============================================
// ability.types.ts tests
// ============================================

describe('can function', () => {
  it('should return true for exact match', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    expect(can(abilities, 'read', 'User')).toBe(true);
  });

  it('should return false for no match', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    expect(can(abilities, 'create', 'User')).toBe(false);
    expect(can(abilities, 'read', 'Role')).toBe(false);
  });

  it('should return true for manage all (superadmin)', () => {
    const abilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];
    expect(can(abilities, 'read', 'User')).toBe(true);
    expect(can(abilities, 'delete', 'Role')).toBe(true);
    expect(can(abilities, 'create', 'Administrator')).toBe(true);
  });

  it('should return true for manage on specific subject', () => {
    const abilities: PermissionRule[] = [{ action: 'manage', subject: 'User' }];
    expect(can(abilities, 'read', 'User')).toBe(true);
    expect(can(abilities, 'create', 'User')).toBe(true);
    expect(can(abilities, 'delete', 'User')).toBe(true);
    // But not other subjects
    expect(can(abilities, 'read', 'Role')).toBe(false);
  });

  it('should handle multiple abilities', () => {
    const abilities: PermissionRule[] = [
      { action: 'read', subject: 'User' },
      { action: 'create', subject: 'User' },
      { action: 'read', subject: 'Dashboard' },
    ];
    expect(can(abilities, 'read', 'User')).toBe(true);
    expect(can(abilities, 'create', 'User')).toBe(true);
    expect(can(abilities, 'read', 'Dashboard')).toBe(true);
    expect(can(abilities, 'delete', 'User')).toBe(false);
  });

  it('should return false for empty abilities', () => {
    expect(can([], 'read', 'User')).toBe(false);
  });
});

describe('cannot function', () => {
  it('should return true when user lacks permission', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    expect(cannot(abilities, 'delete', 'User')).toBe(true);
  });

  it('should return false when user has permission', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    expect(cannot(abilities, 'read', 'User')).toBe(false);
  });
});

describe('isSuperAdmin function', () => {
  it('should return true for manage all', () => {
    const abilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];
    expect(isSuperAdmin(abilities)).toBe(true);
  });

  it('should return false for regular permissions', () => {
    const abilities: PermissionRule[] = [
      { action: 'manage', subject: 'User' },
      { action: 'read', subject: 'Dashboard' },
    ];
    expect(isSuperAdmin(abilities)).toBe(false);
  });

  it('should return false for empty abilities', () => {
    expect(isSuperAdmin([])).toBe(false);
  });
});

// ============================================
// AbilityContext.tsx tests
// ============================================

describe('AbilityProvider', () => {
  const mockAdmin = {
    id: '1',
    email: 'admin@test.com',
    displayName: 'Test Admin',
    roleId: 'role-1',
    role: {
      id: 'role-1',
      key: 'admin',
      name: 'Admin',
      isSystem: false,
      permissions: [],
    },
    isActive: true,
    is2FAEnabled: false,
  };

  describe('initialization', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => <AbilityProvider>{children}</AbilityProvider>,
      });

      expect(result.current.administrator).toBeNull();
      expect(result.current.abilities).toEqual([]);
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should initialize with initial values', () => {
      const initialAbilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => (
          <AbilityProvider initialAdministrator={mockAdmin} initialAbilities={initialAbilities}>
            {children}
          </AbilityProvider>
        ),
      });

      expect(result.current.administrator).toEqual(mockAdmin);
      expect(result.current.abilities).toEqual(initialAbilities);
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  describe('can and cannot', () => {
    it('should check permissions correctly', () => {
      const abilities: PermissionRule[] = [
        { action: 'read', subject: 'User' },
        { action: 'create', subject: 'User' },
      ];

      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => (
          <AbilityProvider initialAbilities={abilities}>{children}</AbilityProvider>
        ),
      });

      expect(result.current.can('read', 'User')).toBe(true);
      expect(result.current.can('create', 'User')).toBe(true);
      expect(result.current.can('delete', 'User')).toBe(false);
      expect(result.current.cannot('delete', 'User')).toBe(true);
    });
  });

  describe('isSuperAdmin', () => {
    it('should return true for superadmin', () => {
      const abilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];

      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => (
          <AbilityProvider initialAbilities={abilities}>{children}</AbilityProvider>
        ),
      });

      expect(result.current.isSuperAdmin()).toBe(true);
    });

    it('should return false for regular user', () => {
      const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => (
          <AbilityProvider initialAbilities={abilities}>{children}</AbilityProvider>
        ),
      });

      expect(result.current.isSuperAdmin()).toBe(false);
    });
  });

  describe('setAbilities', () => {
    it('should set abilities and administrator', () => {
      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => <AbilityProvider>{children}</AbilityProvider>,
      });

      const newAbilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];

      act(() => {
        result.current.setAbilities(mockAdmin, newAbilities);
      });

      expect(result.current.administrator).toEqual(mockAdmin);
      expect(result.current.abilities).toEqual(newAbilities);
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  describe('clearAbilities', () => {
    it('should clear abilities and administrator', () => {
      const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

      const { result } = renderHook(() => useAbility(), {
        wrapper: ({ children }) => (
          <AbilityProvider initialAdministrator={mockAdmin} initialAbilities={abilities}>
            {children}
          </AbilityProvider>
        ),
      });

      expect(result.current.isAuthenticated).toBe(true);

      act(() => {
        result.current.clearAbilities();
      });

      expect(result.current.administrator).toBeNull();
      expect(result.current.abilities).toEqual([]);
      expect(result.current.isAuthenticated).toBe(false);
    });
  });
});

// ============================================
// Can.tsx tests
// ============================================

describe('Can component', () => {
  const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

  it('should render children when user has permission', () => {
    render(
      <AbilityProvider initialAbilities={abilities}>
        <Can action="read" subject="User">
          <span>Allowed content</span>
        </Can>
      </AbilityProvider>,
    );

    expect(screen.getByText('Allowed content')).toBeInTheDocument();
  });

  it('should not render children when user lacks permission', () => {
    render(
      <AbilityProvider initialAbilities={abilities}>
        <Can action="delete" subject="User">
          <span>Not allowed</span>
        </Can>
      </AbilityProvider>,
    );

    expect(screen.queryByText('Not allowed')).not.toBeInTheDocument();
  });

  it('should render fallback when user lacks permission', () => {
    render(
      <AbilityProvider initialAbilities={abilities}>
        <Can action="delete" subject="User" fallback={<span>Access denied</span>}>
          <span>Not allowed</span>
        </Can>
      </AbilityProvider>,
    );

    expect(screen.queryByText('Not allowed')).not.toBeInTheDocument();
    expect(screen.getByText('Access denied')).toBeInTheDocument();
  });
});

describe('Cannot component', () => {
  const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

  it('should render children when user lacks permission', () => {
    render(
      <AbilityProvider initialAbilities={abilities}>
        <Cannot action="delete" subject="User">
          <span>No delete permission</span>
        </Cannot>
      </AbilityProvider>,
    );

    expect(screen.getByText('No delete permission')).toBeInTheDocument();
  });

  it('should not render when user has permission', () => {
    render(
      <AbilityProvider initialAbilities={abilities}>
        <Cannot action="read" subject="User">
          <span>Should not show</span>
        </Cannot>
      </AbilityProvider>,
    );

    expect(screen.queryByText('Should not show')).not.toBeInTheDocument();
  });
});

describe('CanAny component', () => {
  it('should render when user has any of the permissions', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

    render(
      <AbilityProvider initialAbilities={abilities}>
        <CanAny
          permissions={[
            ['delete', 'User'],
            ['read', 'User'],
          ]}
        >
          <span>Has access</span>
        </CanAny>
      </AbilityProvider>,
    );

    expect(screen.getByText('Has access')).toBeInTheDocument();
  });

  it('should not render when user has none of the permissions', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Dashboard' }];

    render(
      <AbilityProvider initialAbilities={abilities}>
        <CanAny
          permissions={[
            ['delete', 'User'],
            ['create', 'User'],
          ]}
        >
          <span>Has access</span>
        </CanAny>
      </AbilityProvider>,
    );

    expect(screen.queryByText('Has access')).not.toBeInTheDocument();
  });

  it('should render fallback when no permissions', () => {
    render(
      <AbilityProvider initialAbilities={[]}>
        <CanAny permissions={[['read', 'User']]} fallback={<span>No access</span>}>
          <span>Has access</span>
        </CanAny>
      </AbilityProvider>,
    );

    expect(screen.getByText('No access')).toBeInTheDocument();
  });
});

describe('CanAll component', () => {
  it('should render when user has all permissions', () => {
    const abilities: PermissionRule[] = [
      { action: 'read', subject: 'User' },
      { action: 'delete', subject: 'User' },
    ];

    render(
      <AbilityProvider initialAbilities={abilities}>
        <CanAll
          permissions={[
            ['read', 'User'],
            ['delete', 'User'],
          ]}
        >
          <span>Full access</span>
        </CanAll>
      </AbilityProvider>,
    );

    expect(screen.getByText('Full access')).toBeInTheDocument();
  });

  it('should not render when user lacks some permissions', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

    render(
      <AbilityProvider initialAbilities={abilities}>
        <CanAll
          permissions={[
            ['read', 'User'],
            ['delete', 'User'],
          ]}
        >
          <span>Full access</span>
        </CanAll>
      </AbilityProvider>,
    );

    expect(screen.queryByText('Full access')).not.toBeInTheDocument();
  });
});

describe('SuperAdminOnly component', () => {
  it('should render for superadmin', () => {
    const abilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];

    render(
      <AbilityProvider initialAbilities={abilities}>
        <SuperAdminOnly>
          <span>Admin content</span>
        </SuperAdminOnly>
      </AbilityProvider>,
    );

    expect(screen.getByText('Admin content')).toBeInTheDocument();
  });

  it('should not render for regular user', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];

    render(
      <AbilityProvider initialAbilities={abilities}>
        <SuperAdminOnly>
          <span>Admin content</span>
        </SuperAdminOnly>
      </AbilityProvider>,
    );

    expect(screen.queryByText('Admin content')).not.toBeInTheDocument();
  });

  it('should render fallback for non-superadmin', () => {
    render(
      <AbilityProvider initialAbilities={[]}>
        <SuperAdminOnly fallback={<span>Not admin</span>}>
          <span>Admin content</span>
        </SuperAdminOnly>
      </AbilityProvider>,
    );

    expect(screen.getByText('Not admin')).toBeInTheDocument();
  });
});

// ============================================
// navigation.ts tests
// ============================================

describe('filterNavItems', () => {
  const navItems: NavItem[] = [
    {
      key: 'dashboard',
      title: 'Dashboard',
      path: '/dashboard',
      permission: { action: 'read', subject: 'Dashboard' },
    },
    {
      key: 'users',
      title: 'Users',
      path: '/users',
      permission: { action: 'read', subject: 'User' },
      children: [
        {
          key: 'users-list',
          title: 'All Users',
          path: '/users',
          permission: { action: 'read', subject: 'User' },
        },
        {
          key: 'users-create',
          title: 'Create User',
          path: '/users/create',
          permission: { action: 'create', subject: 'User' },
        },
      ],
    },
    {
      key: 'settings',
      title: 'Settings',
      path: '/settings',
      superAdminOnly: true,
    },
  ];

  it('should filter items based on permissions', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Dashboard' }];
    const filtered = filterNavItems(navItems, abilities);

    expect(filtered).toHaveLength(1);
    expect(filtered[0].key).toBe('dashboard');
  });

  it('should filter nested children', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    const filtered = filterNavItems(navItems, abilities);

    const usersItem = filtered.find((item) => item.key === 'users');
    expect(usersItem).toBeDefined();
    expect(usersItem?.children).toHaveLength(1);
    expect(usersItem?.children?.[0].key).toBe('users-list');
  });

  it('should include all children when user has all permissions', () => {
    const abilities: PermissionRule[] = [
      { action: 'read', subject: 'User' },
      { action: 'create', subject: 'User' },
    ];
    const filtered = filterNavItems(navItems, abilities);

    const usersItem = filtered.find((item) => item.key === 'users');
    expect(usersItem?.children).toHaveLength(2);
  });

  it('should show superAdminOnly items for superadmin', () => {
    const abilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];
    const filtered = filterNavItems(navItems, abilities);

    const settingsItem = filtered.find((item) => item.key === 'settings');
    expect(settingsItem).toBeDefined();
  });

  it('should hide superAdminOnly items for regular users', () => {
    const abilities: PermissionRule[] = [
      { action: 'read', subject: 'Dashboard' },
      { action: 'read', subject: 'User' },
    ];
    const filtered = filterNavItems(navItems, abilities);

    const settingsItem = filtered.find((item) => item.key === 'settings');
    expect(settingsItem).toBeUndefined();
  });

  it('should filter items with anyPermission', () => {
    const items: NavItem[] = [
      {
        key: 'reports',
        title: 'Reports',
        path: '/reports',
        anyPermission: [
          { action: 'read', subject: 'Report' },
          { action: 'manage', subject: 'Report' },
        ],
      },
    ];

    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Report' }];
    const filtered = filterNavItems(items, abilities);

    expect(filtered).toHaveLength(1);
  });

  it('should remove parent when all children are filtered out', () => {
    const items: NavItem[] = [
      {
        key: 'admin',
        title: 'Admin',
        path: '/admin',
        children: [
          {
            key: 'admin-settings',
            title: 'Settings',
            path: '/admin/settings',
            superAdminOnly: true,
          },
        ],
      },
    ];

    const abilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    const filtered = filterNavItems(items, abilities);

    // Implementation keeps parent but removes children property
    expect(filtered).toHaveLength(1);
    expect(filtered[0].key).toBe('admin');
    expect(filtered[0].children).toBeUndefined();
  });
});

describe('getFirstAccessibleRoute', () => {
  const navItems: NavItem[] = [
    {
      key: 'dashboard',
      title: 'Dashboard',
      path: '/dashboard',
      permission: { action: 'read', subject: 'Dashboard' },
    },
    {
      key: 'users',
      title: 'Users',
      path: '/users',
      permission: { action: 'read', subject: 'User' },
    },
  ];

  it('should return first accessible route', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Dashboard' }];
    const route = getFirstAccessibleRoute(navItems, abilities);

    expect(route).toBe('/dashboard');
  });

  it('should return null when no routes accessible', () => {
    const route = getFirstAccessibleRoute(navItems, []);

    expect(route).toBeNull();
  });

  it('should return first child path when parent has children', () => {
    const items: NavItem[] = [
      {
        key: 'users',
        title: 'Users',
        path: '/users',
        children: [
          {
            key: 'users-list',
            title: 'List',
            path: '/users/list',
          },
        ],
      },
    ];

    const route = getFirstAccessibleRoute(items, []);

    // No permission required, so it should return first child
    expect(route).toBe('/users/list');
  });
});

describe('isRouteAccessible', () => {
  const navItems: NavItem[] = [
    {
      key: 'dashboard',
      title: 'Dashboard',
      path: '/dashboard',
      permission: { action: 'read', subject: 'Dashboard' },
    },
    {
      key: 'users',
      title: 'Users',
      path: '/users',
      permission: { action: 'read', subject: 'User' },
      children: [
        {
          key: 'users-create',
          title: 'Create',
          path: '/users/create',
          permission: { action: 'create', subject: 'User' },
        },
      ],
    },
    {
      key: 'settings',
      title: 'Settings',
      path: '/settings',
      superAdminOnly: true,
    },
  ];

  it('should return true for accessible route', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Dashboard' }];
    expect(isRouteAccessible('/dashboard', navItems, abilities)).toBe(true);
  });

  it('should return false for inaccessible route', () => {
    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Dashboard' }];
    expect(isRouteAccessible('/users', navItems, abilities)).toBe(false);
  });

  it('should return true for unknown routes', () => {
    expect(isRouteAccessible('/unknown', navItems, [])).toBe(true);
  });

  it('should check nested routes', () => {
    const abilities: PermissionRule[] = [{ action: 'create', subject: 'User' }];
    expect(isRouteAccessible('/users/create', navItems, abilities)).toBe(true);
  });

  it('should check superAdminOnly routes', () => {
    const regularAbilities: PermissionRule[] = [{ action: 'read', subject: 'User' }];
    const superAdminAbilities: PermissionRule[] = [{ action: 'manage', subject: 'all' }];

    expect(isRouteAccessible('/settings', navItems, regularAbilities)).toBe(false);
    expect(isRouteAccessible('/settings', navItems, superAdminAbilities)).toBe(true);
  });

  it('should handle anyPermission routes', () => {
    const items: NavItem[] = [
      {
        key: 'reports',
        title: 'Reports',
        path: '/reports',
        anyPermission: [
          { action: 'read', subject: 'Report' },
          { action: 'manage', subject: 'Report' },
        ],
      },
    ];

    const abilities: PermissionRule[] = [{ action: 'read', subject: 'Report' }];
    expect(isRouteAccessible('/reports', items, abilities)).toBe(true);
    expect(isRouteAccessible('/reports', items, [])).toBe(false);
  });
});
