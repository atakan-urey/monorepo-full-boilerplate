/**
 * Frontend CASL Types
 *
 * Shared type definitions for frontend CASL integration.
 */

/**
 * Available permission actions
 */
export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'manage';

/**
 * Available permission subjects
 * Add project-specific subjects as needed
 */
export type PermissionSubject =
  | 'Administrator'
  | 'Role'
  | 'Permission'
  | 'User'
  | 'Customer'
  | 'Settings'
  | 'AuditLog'
  | 'Dashboard'
  | 'Content'
  | 'Report'
  | 'all';

/**
 * Permission rule
 */
export interface PermissionRule {
  action: PermissionAction;
  subject: PermissionSubject;
  conditions?: Record<string, unknown>;
}

/**
 * Role DTO from API
 */
export interface RoleDto {
  id: string;
  key: string;
  name: string;
  description?: string;
  isSystem: boolean;
  permissions: PermissionRule[];
}

/**
 * Administrator DTO from API
 */
export interface AdministratorDto {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  avatarUrl?: string;
  roleId: string;
  role: RoleDto;
  isActive: boolean;
  is2FAEnabled: boolean;
  lastLoginAt?: string;
  lastLoginIp?: string;
}

/**
 * Login response from API
 */
export interface AdminLoginResponse {
  token: string;
  administrator: AdministratorDto;
  abilities: PermissionRule[];
}

/**
 * Check if user has permission
 */
export function can(
  abilities: PermissionRule[],
  action: PermissionAction,
  subject: PermissionSubject,
): boolean {
  return abilities.some((ability) => {
    // Check for "manage all" (superadmin)
    if (ability.action === 'manage' && ability.subject === 'all') {
      return true;
    }

    // Check for exact match
    if (ability.action === action && ability.subject === subject) {
      return true;
    }

    // Check for "manage" action on subject
    if (ability.action === 'manage' && ability.subject === subject) {
      return true;
    }

    return false;
  });
}

/**
 * Check if user cannot perform action
 */
export function cannot(
  abilities: PermissionRule[],
  action: PermissionAction,
  subject: PermissionSubject,
): boolean {
  return !can(abilities, action, subject);
}

/**
 * Check if user is SuperAdmin
 */
export function isSuperAdmin(abilities: PermissionRule[]): boolean {
  return abilities.some((ability) => ability.action === 'manage' && ability.subject === 'all');
}
