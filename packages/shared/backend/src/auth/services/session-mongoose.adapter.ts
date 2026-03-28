/**
 * Mongoose Session Persistence Adapter
 *
 * Implements ISessionPersistence for MongoDB using Mongoose.
 * Handles session storage, retrieval, and cleanup operations.
 */

import type { Model, FilterQuery, UpdateQuery } from 'mongoose';
import type { SessionDocument, ISession } from '../entities/session.schema';
import type { ISessionPersistence, SessionData, ListSessionsOptions } from '../types/auth.types';

/**
 * Mongoose Session Adapter Configuration
 */
export interface MongooseSessionAdapterConfig {
  /** Mongoose Session Model */
  model: Model<SessionDocument>;
}

/**
 * Lean document type (plain object from .lean())
 */
interface LeanSessionDocument extends ISession {
  _id: unknown;
  createdAt: Date;
}

/**
 * Convert Mongoose document to SessionData
 */
function toSessionData(doc: LeanSessionDocument | SessionDocument): SessionData {
  const result: SessionData = {
    id: String(doc._id),
    userId: doc.userId,
    userType: doc.userType,
    device: doc.deviceInfo,
    ip: doc.ip,
    isActive: doc.isActive,
    lastActivityAt: doc.lastActivityAt,
    expiresAt: doc.expiresAt,
    createdAt: doc.createdAt,
  };

  // Only add optional properties if they have values
  if (doc.abilities) result.abilities = doc.abilities;
  if (doc.metadata) result.metadata = doc.metadata;
  if (doc.refreshTokenId) result.refreshTokenId = doc.refreshTokenId;
  if (doc.revokedAt) result.revokedAt = doc.revokedAt;
  if (doc.revokedReason) result.revokedReason = doc.revokedReason;
  if (doc.revokedBy) result.revokedBy = doc.revokedBy;

  return result;
}

/**
 * Mongoose Session Persistence Adapter
 */
export class MongooseSessionAdapter implements ISessionPersistence {
  private readonly model: Model<SessionDocument>;

  constructor(config: MongooseSessionAdapterConfig) {
    this.model = config.model;
  }

  /**
   * Create a new session
   */
  async create(data: SessionData): Promise<SessionData> {
    const session = new this.model({
      _id: data.id, // Use provided ID or let Mongoose generate
      userId: data.userId,
      userType: data.userType,
      deviceHash: data.device.hash,
      deviceInfo: data.device,
      ip: data.ip,
      abilities: data.abilities,
      metadata: data.metadata,
      refreshTokenId: data.refreshTokenId,
      isActive: data.isActive,
      lastActivityAt: data.lastActivityAt,
      expiresAt: data.expiresAt,
    });

    const saved = await session.save();
    return toSessionData(saved);
  }

  /**
   * Find session by ID
   */
  async findById(id: string): Promise<SessionData | null> {
    const session = await this.model.findById(id).lean().exec();
    return session ? toSessionData(session as unknown as LeanSessionDocument) : null;
  }

  /**
   * Find sessions by user ID
   */
  async findByUserId(userId: string, options?: ListSessionsOptions): Promise<SessionData[]> {
    const filter: FilterQuery<SessionDocument> = { userId };

    if (options?.userType) {
      filter.userType = options.userType;
    }

    if (options?.activeOnly) {
      filter.isActive = true;
    }

    let query = this.model.find(filter).sort({ lastActivityAt: -1 });

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const sessions = await query.lean().exec();
    return sessions.map((doc) => toSessionData(doc as unknown as LeanSessionDocument));
  }

  /**
   * Find session by refresh token ID
   */
  async findByRefreshTokenId(refreshTokenId: string): Promise<SessionData | null> {
    const session = await this.model.findOne({ refreshTokenId }).lean().exec();
    return session ? toSessionData(session as unknown as LeanSessionDocument) : null;
  }

  /**
   * Find session by user ID and device hash
   */
  async findByUserAndDevice(userId: string, deviceHash: string): Promise<SessionData | null> {
    const session = await this.model.findOne({ userId, deviceHash, isActive: true }).lean().exec();
    return session ? toSessionData(session as unknown as LeanSessionDocument) : null;
  }

  /**
   * Update session
   */
  async update(id: string, data: Partial<SessionData>): Promise<SessionData | null> {
    const updateData: UpdateQuery<SessionDocument> = {};

    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.lastActivityAt !== undefined) updateData.lastActivityAt = data.lastActivityAt;
    if (data.abilities !== undefined) updateData.abilities = data.abilities;
    if (data.metadata !== undefined) updateData.metadata = data.metadata;
    if (data.refreshTokenId !== undefined) updateData.refreshTokenId = data.refreshTokenId;
    if (data.revokedAt !== undefined) updateData.revokedAt = data.revokedAt;
    if (data.revokedReason !== undefined) updateData.revokedReason = data.revokedReason;
    if (data.revokedBy !== undefined) updateData.revokedBy = data.revokedBy;

    const session = await this.model.findByIdAndUpdate(id, updateData, { new: true }).lean().exec();

    return session ? toSessionData(session as unknown as LeanSessionDocument) : null;
  }

  /**
   * Count active sessions
   */
  async countActive(userId?: string): Promise<number> {
    const filter: FilterQuery<SessionDocument> = { isActive: true };
    if (userId) {
      filter.userId = userId;
    }
    return this.model.countDocuments(filter).exec();
  }

  /**
   * Delete expired sessions
   * Note: MongoDB TTL index handles this automatically, but this method
   * can be used for manual cleanup if needed
   */
  async deleteExpired(): Promise<number> {
    const result = await this.model.deleteMany({
      expiresAt: { $lt: new Date() },
    });
    return result.deletedCount;
  }

  /**
   * Revoke all sessions for user (except specified session)
   */
  async revokeAllForUser(
    userId: string,
    reason: string,
    revokedBy?: string,
    exceptSessionId?: string,
  ): Promise<number> {
    const filter: FilterQuery<SessionDocument> = {
      userId,
      isActive: true,
    };

    if (exceptSessionId) {
      filter._id = { $ne: exceptSessionId };
    }

    const result = await this.model.updateMany(filter, {
      $set: {
        isActive: false,
        revokedAt: new Date(),
        revokedReason: reason,
        revokedBy,
      },
    });

    return result.modifiedCount;
  }

  /**
   * Revoke session by device hash
   */
  async revokeByDevice(userId: string, deviceHash: string, reason: string): Promise<boolean> {
    const result = await this.model.updateOne(
      { userId, deviceHash, isActive: true },
      {
        $set: {
          isActive: false,
          revokedAt: new Date(),
          revokedReason: reason,
        },
      },
    );
    return result.modifiedCount > 0;
  }
}

/**
 * Factory function
 */
export function createMongooseSessionAdapter(
  model: Model<SessionDocument>,
): MongooseSessionAdapter {
  return new MongooseSessionAdapter({ model });
}
