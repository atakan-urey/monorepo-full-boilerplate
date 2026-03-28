/**
 * Frontend RBAC Module Exports
 */

// Types
export * from './ability.types';

// Context & Hook
export { AbilityProvider, useAbility } from './AbilityContext';

// Components
export { Can, Cannot, CanAny, CanAll, SuperAdminOnly } from './Can';

// Route Guards
export {
  ProtectedRoute,
  PermissionRoute,
  AnyPermissionRoute,
  SuperAdminRoute,
} from './ProtectedRoute';

// Navigation Utils
export { filterNavItems, getFirstAccessibleRoute, isRouteAccessible } from './navigation';
export type { NavItem } from './navigation';
