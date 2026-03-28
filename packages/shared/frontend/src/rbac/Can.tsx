/**
 * Can Component
 *
 * Declarative permission checking in JSX.
 */

import React from 'react';
import { useAbility } from './AbilityContext';
import type { PermissionAction, PermissionSubject } from './ability.types';

/**
 * Can component props
 */
interface CanProps {
  /** Required action */
  action: PermissionAction;
  /** Required subject */
  subject: PermissionSubject;
  /** Content to render when allowed */
  children: React.ReactNode;
  /** Optional fallback when not allowed */
  fallback?: React.ReactNode;
}

/**
 * Can Component - Renders children only if user has permission
 *
 * @example
 * // Basic usage
 * <Can action="create" subject="User">
 *   <CreateUserButton />
 * </Can>
 *
 * // With fallback
 * <Can action="delete" subject="User" fallback={<DisabledButton />}>
 *   <DeleteUserButton />
 * </Can>
 */
export function Can({ action, subject, children, fallback = null }: CanProps) {
  const { can } = useAbility();

  if (can(action, subject)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

/**
 * Cannot Component - Renders children only if user lacks permission
 *
 * @example
 * <Cannot action="manage" subject="all">
 *   <p>You don't have admin access.</p>
 * </Cannot>
 */
interface CannotProps {
  action: PermissionAction;
  subject: PermissionSubject;
  children: React.ReactNode;
}

export function Cannot({ action, subject, children }: CannotProps) {
  const { cannot } = useAbility();

  if (cannot(action, subject)) {
    return <>{children}</>;
  }

  return null;
}

/**
 * CanAny Component - Renders if user has any of the permissions
 *
 * @example
 * <CanAny
 *   permissions={[
 *     ["read", "User"],
 *     ["manage", "User"]
 *   ]}
 * >
 *   <UsersMenu />
 * </CanAny>
 */
interface CanAnyProps {
  permissions: Array<[PermissionAction, PermissionSubject]>;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function CanAny({ permissions, children, fallback = null }: CanAnyProps) {
  const { can } = useAbility();

  const hasAny = permissions.some(([action, subject]) => can(action, subject));

  if (hasAny) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

/**
 * CanAll Component - Renders only if user has all permissions
 *
 * @example
 * <CanAll
 *   permissions={[
 *     ["delete", "User"],
 *     ["read", "AuditLog"]
 *   ]}
 * >
 *   <DangerousDeleteButton />
 * </CanAll>
 */
interface CanAllProps {
  permissions: Array<[PermissionAction, PermissionSubject]>;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function CanAll({ permissions, children, fallback = null }: CanAllProps) {
  const { can } = useAbility();

  const hasAll = permissions.every(([action, subject]) => can(action, subject));

  if (hasAll) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

/**
 * SuperAdminOnly Component - Renders only for SuperAdmin
 *
 * @example
 * <SuperAdminOnly>
 *   <SystemSettingsButton />
 * </SuperAdminOnly>
 */
interface SuperAdminOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function SuperAdminOnly({ children, fallback = null }: SuperAdminOnlyProps) {
  const { isSuperAdmin } = useAbility();

  if (isSuperAdmin()) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}
