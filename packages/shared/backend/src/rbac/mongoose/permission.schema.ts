/**
 * Permission Schema (Mongoose)
 *
 * Represents atomic CASL permissions.
 */

import { Schema, model, models, Model, Document } from 'mongoose';
import type { PermissionAction, PermissionSubject } from '../casl/ability.types';

/**
 * Permission interface
 */
export interface IPermission {
  action: PermissionAction;
  subject: PermissionSubject;
  title?: string;
  description?: string;
  conditions?: Record<string, unknown>;
  group?: string;
}

/**
 * Permission document interface
 */
export interface PermissionDocument extends IPermission, Document {}

/**
 * Permission schema
 */
export const PermissionSchema = new Schema<PermissionDocument>(
  {
    action: {
      type: String,
      required: true,
      enum: ['create', 'read', 'update', 'delete', 'manage'],
      index: true,
    },
    subject: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      maxlength: 100,
    },
    description: {
      type: String,
      maxlength: 255,
    },
    conditions: {
      type: Schema.Types.Mixed,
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
    collection: 'permissions',
  },
);

// Unique compound index on action + subject
PermissionSchema.index({ action: 1, subject: 1 }, { unique: true });

/**
 * Get or create Permission model.
 * Uses mongoose.models registry to avoid duplicate registration.
 */
export function getPermissionModel(): Model<PermissionDocument> {
  return (
    (models['Permission'] as Model<PermissionDocument>) ||
    model<PermissionDocument>('Permission', PermissionSchema)
  );
}
