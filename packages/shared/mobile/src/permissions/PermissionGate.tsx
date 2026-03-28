/**
 * PermissionGate Component
 *
 * Declarative permission checking for React Native.
 * Renders children only if the user has the required permission.
 */

import React from 'react';
import { useAbilityStore } from './use-ability';
import { can } from './ability';
import type { PermissionAction, PermissionSubject } from './ability';

interface PermissionGateProps {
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
 * PermissionGate - Renders children only if user has permission
 *
 * @example
 * ```tsx
 * <PermissionGate action="create" subject="Post">
 *   <CreatePostButton />
 * </PermissionGate>
 *
 * <PermissionGate action="delete" subject="User" fallback={<Text>No access</Text>}>
 *   <DeleteUserButton />
 * </PermissionGate>
 * ```
 */
export function PermissionGate({
  action,
  subject,
  children,
  fallback = null,
}: PermissionGateProps) {
  const abilities = useAbilityStore((s) => s.abilities);

  if (!can(abilities, action, subject)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

interface PermissionGateAnyProps {
  /** List of [action, subject] tuples - renders if user has ANY */
  permissions: Array<[PermissionAction, PermissionSubject]>;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * PermissionGateAny - Renders if user has ANY of the listed permissions
 *
 * @example
 * ```tsx
 * <PermissionGateAny permissions={[['read', 'User'], ['manage', 'User']]}>
 *   <UsersTab />
 * </PermissionGateAny>
 * ```
 */
export function PermissionGateAny({
  permissions,
  children,
  fallback = null,
}: PermissionGateAnyProps) {
  const abilities = useAbilityStore((s) => s.abilities);
  const hasAny = permissions.some(([a, s]) => can(abilities, a, s));

  if (!hasAny) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

interface PermissionGateAllProps {
  /** List of [action, subject] tuples - renders only if user has ALL */
  permissions: Array<[PermissionAction, PermissionSubject]>;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * PermissionGateAll - Renders only if user has ALL listed permissions
 *
 * @example
 * ```tsx
 * <PermissionGateAll permissions={[['delete', 'User'], ['read', 'AuditLog']]}>
 *   <DangerousDeleteButton />
 * </PermissionGateAll>
 * ```
 */
export function PermissionGateAll({
  permissions,
  children,
  fallback = null,
}: PermissionGateAllProps) {
  const abilities = useAbilityStore((s) => s.abilities);
  const hasAll = permissions.every(([a, s]) => can(abilities, a, s));

  if (!hasAll) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

interface SuperAdminOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * SuperAdminOnly - Renders only for users with "manage all" permission
 *
 * @example
 * ```tsx
 * <SuperAdminOnly>
 *   <SystemSettingsButton />
 * </SuperAdminOnly>
 * ```
 */
export function SuperAdminOnly({ children, fallback = null }: SuperAdminOnlyProps) {
  const abilities = useAbilityStore((s) => s.abilities);
  const isAdmin = abilities.some((a) => a.action === 'manage' && a.subject === 'all');

  if (!isAdmin) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
