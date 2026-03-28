/**
 * Session Schema (Mongoose)
 *
 * Stores user sessions with device fingerprinting, CASL abilities,
 * and support for concurrent session management.
 */

import { Schema, model, Document } from 'mongoose';
import type { DeviceFingerprint, PermissionRule } from '../types/auth.types';

/**
 * Session interface
 */
export interface ISession {
  userId: string;
  userType: string;
  deviceHash: string;
  deviceInfo: DeviceFingerprint;
  ip: string;
  abilities?: PermissionRule[];
  metadata?: Record<string, unknown>;
  refreshTokenId?: string;
  isActive: boolean;
  lastActivityAt: Date;
  expiresAt: Date;
  revokedAt?: Date;
  revokedReason?: string;
  revokedBy?: string;
}

/**
 * Session document interface
 */
export interface SessionDocument extends ISession, Document {
  createdAt: Date;
}

/**
 * Session schema
 */
export const SessionSchema = new Schema<SessionDocument>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
      maxlength: 255,
    },
    userType: {
      type: String,
      required: true,
      index: true,
      maxlength: 50,
    },
    deviceHash: {
      type: String,
      required: true,
      index: true,
      maxlength: 64,
    },
    deviceInfo: {
      type: Schema.Types.Mixed,
      required: true,
    },
    ip: {
      type: String,
      required: true,
      maxlength: 45,
    },
    abilities: {
      type: [Schema.Types.Mixed],
      default: undefined,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    refreshTokenId: {
      type: String,
      index: true,
      sparse: true,
      maxlength: 255,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    revokedAt: {
      type: Date,
    },
    revokedReason: {
      type: String,
      maxlength: 50,
    },
    revokedBy: {
      type: String,
      maxlength: 255,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
    versionKey: false,
    collection: 'sessions',
  },
);

// Compound indexes for common queries
SessionSchema.index({ userId: 1, isActive: 1 });
SessionSchema.index({ userId: 1, deviceHash: 1 });

// TTL index for automatic cleanup of expired sessions
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SessionModel = model<SessionDocument>('Session', SessionSchema);
