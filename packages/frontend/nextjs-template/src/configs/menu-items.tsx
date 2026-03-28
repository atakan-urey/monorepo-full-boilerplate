import type { MenuItemData } from '@boilerplate/types';

export const dashboardMenuItems: MenuItemData[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/dashboard',
    icon: 'home',
    exactMatch: true,
  },
  {
    id: 'analytics-section',
    label: 'Analytics',
    icon: 'bar-chart',
    isSection: false,
    children: [
      {
        id: 'analytics-overview',
        label: 'Overview',
        href: '/dashboard/analytics',
        icon: 'pie-chart',
      },
      {
        id: 'analytics-reports',
        label: 'Reports',
        href: '/dashboard/analytics/reports',
        icon: 'file-text',
      },
    ],
  },
  {
    id: 'users',
    label: 'Users',
    href: '/dashboard/users',
    icon: 'users',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/dashboard/settings',
    icon: 'settings',
  },
];
