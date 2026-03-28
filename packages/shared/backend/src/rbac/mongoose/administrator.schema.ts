/**
 * Administrator Schema (Mongoose)
 *
 * Admin panel user with role-based permissions.
 * Core fields only - extend in your project for additional features (2FA, lock, etc.)
 */

import { Schema, model, models, Model, Document, Types } from 'mongoose';
import type { RoleDocument } from './role.schema';

/**
 * Administrator interface
 */
export interface IAdministrator {
  email: string;
  phone?: string;
  passwordHash: string;
  displayName: string;
  avatarUrl?: string;
  role: Types.ObjectId | RoleDocument;
  isActive: boolean;
  lastLoginAt?: Date;
  lastLoginIp?: string;
}

/**
 * Administrator document interface
 */
export interface AdministratorDocument extends IAdministrator, Document {}

/**
 * Administrator schema
 */
export const AdministratorSchema = new Schema<AdministratorDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
      index: true,
    },
    phone: {
      type: String,
      maxlength: 20,
      sparse: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    displayName: {
      type: String,
      required: true,
      maxlength: 100,
    },
    avatarUrl: {
      type: String,
      maxlength: 500,
    },
    role: {
      type: Schema.Types.ObjectId,
      ref: 'Role',
      required: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastLoginAt: {
      type: Date,
    },
    lastLoginIp: {
      type: String,
      maxlength: 45,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'administrators',
  },
);

/**
 * Get or create Administrator model.
 * Uses mongoose.models registry to avoid duplicate registration.
 * Projects can register their own 'Administrator' model with a custom schema
 * before calling this function.
 */
export function getAdministratorModel(): Model<AdministratorDocument> {
  return (
    (models['Administrator'] as Model<AdministratorDocument>) ||
    model<AdministratorDocument>('Administrator', AdministratorSchema)
  );
}
