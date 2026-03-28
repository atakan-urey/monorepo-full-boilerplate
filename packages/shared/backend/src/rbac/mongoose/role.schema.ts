/**
 * Role Schema (Mongoose)
 *
 * Represents a role with assigned permissions.
 */

import { Schema, model, models, Model, Document } from 'mongoose';

/**
 * Role interface
 */
export interface IRole {
  name: string;
  key: string;
  description?: string;
  isSystem: boolean;
  group?: string;
}

/**
 * Role document interface
 */
export interface RoleDocument extends IRole, Document {}

/**
 * Role schema
 */
export const RoleSchema = new Schema<RoleDocument>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      maxlength: 50,
      index: true,
    },
    key: {
      type: String,
      required: true,
      unique: true,
      maxlength: 50,
      index: true,
    },
    description: {
      type: String,
      maxlength: 255,
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
    group: {
      type: String,
      maxlength: 50,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'roles',
  },
);

/**
 * Get or create Role model.
 * Uses mongoose.models registry to avoid duplicate registration.
 */
export function getRoleModel(): Model<RoleDocument> {
  return (models['Role'] as Model<RoleDocument>) || model<RoleDocument>('Role', RoleSchema);
}
