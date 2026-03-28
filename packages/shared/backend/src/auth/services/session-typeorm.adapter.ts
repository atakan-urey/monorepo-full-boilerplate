/**
 * TypeORM Session Persistence Adapter
 *
 * Implements ISessionPersistence for PostgreSQL using TypeORM.
 * Handles session storage, retrieval, and cleanup operations.
 */

import { LessThan } from 'typeorm';
import type { Repository, DataSource, FindOptionsWhere } from 'typeorm';
import { Session } from '../entities/session.entity';
import type { ISessionPersistence, SessionData, ListSessionsOptions } from '../types/auth.types';

/**
 * TypeORM Session Adapter Configuration
 */
export interface TypeORMSessionAdapterConfig {
  /** TypeORM DataSource instance */
  dataSource: DataSource;
}

/**
 * Convert Session entity to SessionData
 */
function toSessionData(entity: Session): SessionData {
  const result: SessionData = {
    id: entity.id,
    userId: entity.userId,
    userType: entity.userType,
    device: entity.deviceInfo,
    ip: entity.ip,
    isActive: entity.isActive,
    lastActivityAt: entity.lastActivityAt,
    expiresAt: entity.expiresAt,
    createdAt: entity.createdAt,
  };

  // Only add optional properties if they have values
  if (entity.abilities) result.abilities = entity.abilities;
  if (entity.metadata) result.metadata = entity.metadata;
  if (entity.refreshTokenId) result.refreshTokenId = entity.refreshTokenId;
  if (entity.revokedAt) result.revokedAt = entity.revokedAt;
  if (entity.revokedReason) result.revokedReason = entity.revokedReason;
  if (entity.revokedBy) result.revokedBy = entity.revokedBy;

  return result;
}

/**
 * TypeORM Session Persistence Adapter
 */
export class TypeORMSessionAdapter implements ISessionPersistence {
  private readonly repository: Repository<Session>;

  constructor(config: TypeORMSessionAdapterConfig) {
    this.repository = config.dataSource.getRepository(Session);
  }

  /**
   * Create a new session
   */
  async create(data: SessionData): Promise<SessionData> {
    const session = this.repository.create({
      id: data.id,
      userId: data.userId,
      userType: data.userType,
      deviceHash: data.device.hash,
      deviceInfo: data.device,
      ip: data.ip,
      abilities: data.abilities ?? null,
      metadata: data.metadata ?? null,
      refreshTokenId: data.refreshTokenId ?? null,
      isActive: data.isActive,
      lastActivityAt: data.lastActivityAt,
      expiresAt: data.expiresAt,
    });

    const saved = await this.repository.save(session);
    return toSessionData(saved);
  }

  /**
   * Find session by ID
   */
  async findById(id: string): Promise<SessionData | null> {
    const session = await this.repository.findOne({ where: { id } });
    return session ? toSessionData(session) : null;
  }

  /**
   * Find sessions by user ID
   */
  async findByUserId(userId: string, options?: ListSessionsOptions): Promise<SessionData[]> {
    const where: FindOptionsWhere<Session> = { userId };

    if (options?.userType) {
      where.userType = options.userType;
    }

    if (options?.activeOnly) {
      where.isActive = true;
    }

    const findOptions: {
      where: FindOptionsWhere<Session>;
      order: { lastActivityAt: 'DESC' };
      take?: number;
    } = {
      where,
      order: { lastActivityAt: 'DESC' },
    };

    if (options?.limit) {
      findOptions.take = options.limit;
    }

    const sessions = await this.repository.find(findOptions);

    return sessions.map(toSessionData);
  }

  /**
   * Find session by refresh token ID
   */
  async findByRefreshTokenId(refreshTokenId: string): Promise<SessionData | null> {
    const session = await this.repository.findOne({ where: { refreshTokenId } });
    return session ? toSessionData(session) : null;
  }

  /**
   * Find session by user ID and device hash
   */
  async findByUserAndDevice(userId: string, deviceHash: string): Promise<SessionData | null> {
    const session = await this.repository.findOne({
      where: { userId, deviceHash, isActive: true },
    });
    return session ? toSessionData(session) : null;
  }

  /**
   * Update session
   */
  async update(id: string, data: Partial<SessionData>): Promise<SessionData | null> {
    const updateData: Record<string, unknown> = {};

    if (data.isActive !== undefined) updateData['isActive'] = data.isActive;
    if (data.lastActivityAt !== undefined) updateData['lastActivityAt'] = data.lastActivityAt;
    if (data.abilities !== undefined) updateData['abilities'] = data.abilities ?? null;
    if (data.metadata !== undefined) updateData['metadata'] = data.metadata ?? null;
    if (data.refreshTokenId !== undefined)
      updateData['refreshTokenId'] = data.refreshTokenId ?? null;
    if (data.revokedAt !== undefined) updateData['revokedAt'] = data.revokedAt ?? null;
    if (data.revokedReason !== undefined) updateData['revokedReason'] = data.revokedReason ?? null;
    if (data.revokedBy !== undefined) updateData['revokedBy'] = data.revokedBy ?? null;

    await this.repository.update(id, updateData);
    return this.findById(id);
  }

  /**
   * Count active sessions
   */
  async countActive(userId?: string): Promise<number> {
    const where: FindOptionsWhere<Session> = { isActive: true };
    if (userId) {
      where.userId = userId;
    }
    return this.repository.count({ where });
  }

  /**
   * Delete expired sessions
   */
  async deleteExpired(): Promise<number> {
    const result = await this.repository.delete({
      expiresAt: LessThan(new Date()),
    });
    return result.affected || 0;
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
    const queryBuilder = this.repository
      .createQueryBuilder()
      .update(Session)
      .set({
        isActive: false,
        revokedAt: new Date(),
        revokedReason: reason,
        revokedBy: revokedBy ?? null,
      })
      .where('userId = :userId', { userId })
      .andWhere('isActive = :isActive', { isActive: true });

    if (exceptSessionId) {
      queryBuilder.andWhere('id != :exceptSessionId', { exceptSessionId });
    }

    const result = await queryBuilder.execute();
    return result.affected || 0;
  }

  /**
   * Revoke session by device hash
   */
  async revokeByDevice(userId: string, deviceHash: string, reason: string): Promise<boolean> {
    const result = await this.repository.update(
      { userId, deviceHash, isActive: true },
      {
        isActive: false,
        revokedAt: new Date(),
        revokedReason: reason,
      },
    );
    return (result.affected || 0) > 0;
  }
}

/**
 * Factory function
 */
export function createTypeORMSessionAdapter(dataSource: DataSource): TypeORMSessionAdapter {
  return new TypeORMSessionAdapter({ dataSource });
}
