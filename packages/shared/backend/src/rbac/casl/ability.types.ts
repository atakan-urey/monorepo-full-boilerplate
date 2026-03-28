/**
 * CASL Ability Types
 *
 * Type definitions for CASL integration
 */

import type { Ability, RawRuleOf } from '@casl/ability';

/**
 * Available CASL actions
 */
export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'manage'; // manage = full CRUD

/**
 * Available CASL subjects - customize per project
 * 'all' grants access to all subjects
 */
export type PermissionSubject =
  // Core Admin
  | 'Administrator'
  | 'Role'
  | 'Permission'
  // Audit & Settings
  | 'AuditLog'
  | 'Settings'
  // Dashboard
  | 'Dashboard'
  // User Management (customize per project)
  | 'User'
  | 'Customer'
  // Content (customize per project)
  | 'Content'
  | 'Report'
  // Special
  | 'all';

/**
 * Permission rule interface
 */
export interface PermissionRule {
  action: PermissionAction;
  subject: PermissionSubject;
  conditions?: Record<string, unknown>;
}

/**
 * Application ability type
 */
export type AppAbility = Ability<[PermissionAction, PermissionSubject]>;

/**
 * Raw rule type for JSON serialization
 */
export type AppAbilityRule = RawRuleOf<AppAbility>;

/**
 * Permission DTO for API responses
 */
export interface PermissionDto {
  id: string;
  action: PermissionAction;
  subject: PermissionSubject;
  description?: string | null;
}

/**
 * Role DTO for API responses
 */
export interface RoleDto {
  id: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  permissions: PermissionDto[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Administrator DTO for API responses (without sensitive data)
 */
export interface AdministratorDto {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  role: RoleDto;
  isActive: boolean;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Login response with ability rules
 */
export interface AdminLoginResponse {
  administrator: AdministratorDto;
  token: string;
  abilities: PermissionRule[];
}
