/**
 * Protected Route Component
 *
 * Route wrapper that checks permissions before rendering.
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAbility } from './AbilityContext';
import type { PermissionAction, PermissionSubject } from './ability.types';

/**
 * Protected Route Props
 */
interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Redirect path when not authenticated */
  loginPath?: string;
  /** Redirect path when not authorized */
  forbiddenPath?: string;
}

/**
 * ProtectedRoute - Requires authentication
 *
 * @example
 * <Route
 *   path="/dashboard"
 *   element={
 *     <ProtectedRoute>
 *       <Dashboard />
 *     </ProtectedRoute>
 *   }
 * />
 */
export function ProtectedRoute({
  children,
  loginPath = '/login',
  forbiddenPath: _forbiddenPath = '/403',
}: ProtectedRouteProps) {
  const { isAuthenticated } = useAbility();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

/**
 * Permission Route Props
 */
interface PermissionRouteProps extends ProtectedRouteProps {
  action: PermissionAction;
  subject: PermissionSubject;
}

/**
 * PermissionRoute - Requires specific permission
 *
 * @example
 * <Route
 *   path="/users"
 *   element={
 *     <PermissionRoute action="read" subject="User">
 *       <UserList />
 *     </PermissionRoute>
 *   }
 * />
 */
export function PermissionRoute({
  children,
  action,
  subject,
  loginPath = '/login',
  forbiddenPath = '/403',
}: PermissionRouteProps) {
  const { isAuthenticated, can } = useAbility();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (!can(action, subject)) {
    return <Navigate to={forbiddenPath} replace />;
  }

  return <>{children}</>;
}

/**
 * Any Permission Route Props
 */
interface AnyPermissionRouteProps extends ProtectedRouteProps {
  permissions: Array<[PermissionAction, PermissionSubject]>;
}

/**
 * AnyPermissionRoute - Requires any of the permissions
 *
 * @example
 * <Route
 *   path="/management"
 *   element={
 *     <AnyPermissionRoute
 *       permissions={[
 *         ["manage", "User"],
 *         ["manage", "Content"]
 *       ]}
 *     >
 *       <ManagementPage />
 *     </AnyPermissionRoute>
 *   }
 * />
 */
export function AnyPermissionRoute({
  children,
  permissions,
  loginPath = '/login',
  forbiddenPath = '/403',
}: AnyPermissionRouteProps) {
  const { isAuthenticated, can } = useAbility();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  const hasAny = permissions.some(([action, subject]) => can(action, subject));

  if (!hasAny) {
    return <Navigate to={forbiddenPath} replace />;
  }

  return <>{children}</>;
}

/**
 * SuperAdmin Route - Only for SuperAdmin
 *
 * @example
 * <Route
 *   path="/system-settings"
 *   element={
 *     <SuperAdminRoute>
 *       <SystemSettings />
 *     </SuperAdminRoute>
 *   }
 * />
 */
export function SuperAdminRoute({
  children,
  loginPath = '/login',
  forbiddenPath = '/403',
}: ProtectedRouteProps) {
  const { isAuthenticated, isSuperAdmin } = useAbility();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (!isSuperAdmin()) {
    return <Navigate to={forbiddenPath} replace />;
  }

  return <>{children}</>;
}
