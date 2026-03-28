/**
 * RolePermission Schema (Mongoose)
 *
 * Junction table for Role <-> Permission many-to-many relationship.
 */

import { Schema, model, models, Model, Document, Types } from 'mongoose';
import type { PermissionDocument } from './permission.schema';
import type { RoleDocument } from './role.schema';

/**
 * RolePermission interface
 */
export interface IRolePermission {
  role: Types.ObjectId | RoleDocument;
  permission: Types.ObjectId | PermissionDocument;
}

/**
 * RolePermission document interface
 */
export interface RolePermissionDocument extends IRolePermission, Document {}

/**
 * RolePermission schema
 */
export const RolePermissionSchema = new Schema<RolePermissionDocument>(
  {
    role: {
      type: Schema.Types.ObjectId,
      ref: 'Role',
      required: true,
      index: true,
    },
    permission: {
      type: Schema.Types.ObjectId,
      ref: 'Permission',
      required: true,
      index: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
    collection: 'role_permissions',
  },
);

// Unique compound index to prevent duplicate role-permission pairs
RolePermissionSchema.index({ role: 1, permission: 1 }, { unique: true });

/**
 * Get or create RolePermission model.
 * Uses mongoose.models registry to avoid duplicate registration.
 */
export function getRolePermissionModel(): Model<RolePermissionDocument> {
  return (
    (models['RolePermission'] as Model<RolePermissionDocument>) ||
    model<RolePermissionDocument>('RolePermission', RolePermissionSchema)
  );
}
