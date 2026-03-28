/**
 * Navigation & Routing Types - Shared across Frontend and Mobile
 */

import type { UserRole } from './user';

/**
 * Route definition
 */
export interface RouteDefinition {
  path: string;
  name: string;
  title?: string;
  icon?: string;
  requiredRoles?: UserRole[];
  requiredPermissions?: string[];
  isPublic?: boolean;
  showInNav?: boolean;
  children?: RouteDefinition[];
}

/**
 * Breadcrumb item
 */
export interface BreadcrumbItem {
  label: string;
  path?: string;
  icon?: string;
}

/**
 * Navigation item (for sidebar/navbar)
 */
export interface NavigationItem {
  id: string;
  label: string;
  path?: string;
  icon?: string;
  badge?: string | number;
  badgeColor?: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  children?: NavigationItem[];
  divider?: boolean;
  disabled?: boolean;
  external?: boolean;
}

/**
 * Menu item for sidebar/navbar rendering
 *
 * Extends NavigationItem concept with layout-specific features:
 * section grouping, exact match, RBAC integration
 */
export interface MenuItemData {
  id: string;
  label: string;
  href?: string;
  icon?: string;
  badge?: string | number;
  badgeColor?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  children?: MenuItemData[];
  isSection?: boolean;
  disabled?: boolean;
  external?: boolean;
  exactMatch?: boolean;
  /** CASL action for RBAC filtering */
  action?: string;
  /** CASL subject for RBAC filtering */
  subject?: string;
}

/**
 * Tab item
 */
export interface TabItem {
  id: string;
  label: string;
  icon?: string;
  badge?: string | number;
  disabled?: boolean;
}

/**
 * Deep link params
 */
export interface DeepLinkParams {
  screen: string;
  params?: Record<string, string | number | boolean>;
}

/**
 * Navigation state (for mobile)
 */
export interface NavigationState {
  index: number;
  routes: Array<{
    key: string;
    name: string;
    params?: Record<string, unknown>;
  }>;
}

/**
 * Screen options (mobile)
 * Note: React components should be defined in the app, not in shared types
 */
export interface ScreenOptions {
  title?: string;
  headerShown?: boolean;
  headerBackVisible?: boolean;
  presentation?: 'card' | 'modal' | 'transparentModal';
  animation?: 'default' | 'fade' | 'slide_from_right' | 'slide_from_bottom';
}

/**
 * Route params type helper
 */
export type RouteParams<T extends Record<string, string>> = {
  [K in keyof T]: string;
};

/**
 * Stack screen list (for type-safe navigation in React Native)
 */
export type RootStackParamList = {
  // Auth screens
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token: string };
  VerifyEmail: { token: string };

  // Main screens
  Home: undefined;
  Profile: undefined;
  Settings: undefined;
  Notifications: undefined;

  // Detail screens
  UserDetail: { userId: string };
  ItemDetail: { itemId: string };

  // Modal screens
  ImagePreview: { imageUrl: string };
  Search: { query?: string };
};

/**
 * Tab navigator param list
 */
export type MainTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  ProfileTab: undefined;
  SettingsTab: undefined;
};
