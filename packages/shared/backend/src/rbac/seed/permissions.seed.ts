/**
 * Permissions Seed Data
 *
 * Default permissions for RBAC system.
 * Customize per project by modifying PERMISSION_SUBJECTS.
 */

import type { PermissionAction, PermissionSubject } from '../casl/ability.types';

/**
 * Permission seed data
 */
export interface PermissionSeed {
  action: PermissionAction;
  subject: PermissionSubject;
  title: string;
  description: string;
  group: string;
}

/**
 * Default CASL actions
 */
export const PERMISSION_ACTIONS: PermissionAction[] = [
  'create',
  'read',
  'update',
  'delete',
  'manage',
];

/**
 * Default subjects - customize per project
 */
export const PERMISSION_SUBJECTS: Array<{
  subject: PermissionSubject;
  title: string;
  group: string;
}> = [
  // Admin Management
  { subject: 'Administrator', title: 'Administrators', group: 'admin' },
  { subject: 'Role', title: 'Roles', group: 'admin' },
  { subject: 'Permission', title: 'Permissions', group: 'admin' },

  // System
  { subject: 'Settings', title: 'Settings', group: 'system' },
  { subject: 'AuditLog', title: 'Audit Logs', group: 'system' },
  { subject: 'Dashboard', title: 'Dashboard', group: 'system' },

  // User Management (customize per project)
  { subject: 'User', title: 'Users', group: 'users' },
  { subject: 'Customer', title: 'Customers', group: 'users' },

  // Content (customize per project)
  { subject: 'Content', title: 'Content', group: 'content' },
  { subject: 'Report', title: 'Reports', group: 'content' },
];

/**
 * Action descriptions
 */
const ACTION_DESCRIPTIONS: Record<PermissionAction, string> = {
  create: 'Create new',
  read: 'View',
  update: 'Edit',
  delete: 'Delete',
  manage: 'Full access to',
};

/**
 * Generate all permissions seed data
 */
export function generatePermissionsSeed(): PermissionSeed[] {
  const permissions: PermissionSeed[] = [];

  for (const subjectDef of PERMISSION_SUBJECTS) {
    for (const action of PERMISSION_ACTIONS) {
      permissions.push({
        action,
        subject: subjectDef.subject,
        title: `${ACTION_DESCRIPTIONS[action]} ${subjectDef.title}`,
        description: `${ACTION_DESCRIPTIONS[action]} ${subjectDef.title.toLowerCase()}`,
        group: subjectDef.group,
      });
    }
  }

  // Add special "manage all" permission for SuperAdmin
  permissions.push({
    action: 'manage',
    subject: 'all',
    title: 'Full System Access',
    description: 'Complete access to all system features',
    group: 'admin',
  });

  return permissions;
}

/**
 * Get permissions for a specific group
 */
export function getPermissionsByGroup(group: string): PermissionSeed[] {
  return generatePermissionsSeed().filter((p) => p.group === group);
}

/**
 * Get permissions for a specific subject
 */
export function getPermissionsBySubject(subject: PermissionSubject): PermissionSeed[] {
  return generatePermissionsSeed().filter((p) => p.subject === subject);
}

/**
 * Default role definitions
 */
export const DEFAULT_ROLES = [
  {
    key: 'super_admin',
    name: 'Super Admin',
    description: 'Full system access with all permissions',
    isSystem: true,
    group: 'administrator',
    permissions: [{ action: 'manage' as PermissionAction, subject: 'all' as PermissionSubject }],
  },
  {
    key: 'admin',
    name: 'Administrator',
    description: 'Administrative access to most features',
    isSystem: false,
    group: 'administrator',
    permissions: [
      { action: 'manage' as PermissionAction, subject: 'User' as PermissionSubject },
      { action: 'manage' as PermissionAction, subject: 'Customer' as PermissionSubject },
      { action: 'manage' as PermissionAction, subject: 'Content' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'Dashboard' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'AuditLog' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'Settings' as PermissionSubject },
    ],
  },
  {
    key: 'moderator',
    name: 'Moderator',
    description: 'Content moderation and user management',
    isSystem: false,
    group: 'administrator',
    permissions: [
      { action: 'read' as PermissionAction, subject: 'User' as PermissionSubject },
      { action: 'update' as PermissionAction, subject: 'User' as PermissionSubject },
      { action: 'manage' as PermissionAction, subject: 'Content' as PermissionSubject },
      { action: 'manage' as PermissionAction, subject: 'Report' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'Dashboard' as PermissionSubject },
    ],
  },
  {
    key: 'viewer',
    name: 'Viewer',
    description: 'Read-only access to data',
    isSystem: false,
    group: 'administrator',
    permissions: [
      { action: 'read' as PermissionAction, subject: 'User' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'Customer' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'Content' as PermissionSubject },
      { action: 'read' as PermissionAction, subject: 'Dashboard' as PermissionSubject },
    ],
  },
];
