/**
 * Session Entity (TypeORM)
 *
 * Stores user sessions with device fingerprinting, CASL abilities,
 * and support for concurrent session management.
 */

import { Entity, Column, CreateDateColumn, PrimaryGeneratedColumn, Index } from 'typeorm';
import type { DeviceFingerprint, PermissionRule } from '../types/auth.types';

@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255, name: 'user_id' })
  @Index()
  userId!: string;

  @Column({ type: 'varchar', length: 50, name: 'user_type' })
  @Index()
  userType!: string;

  @Column({ type: 'varchar', length: 64, name: 'device_hash' })
  @Index()
  deviceHash!: string;

  @Column({ type: 'jsonb', name: 'device_info' })
  deviceInfo!: DeviceFingerprint;

  @Column({ type: 'varchar', length: 45 })
  ip!: string;

  @Column({ type: 'jsonb', nullable: true })
  abilities!: PermissionRule[] | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'refresh_token_id' })
  @Index({ sparse: true })
  refreshTokenId!: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  @Index()
  isActive!: boolean;

  @Column({ type: 'timestamp', name: 'last_activity_at' })
  @Index()
  lastActivityAt!: Date;

  @Column({ type: 'timestamp', name: 'expires_at' })
  @Index()
  expiresAt!: Date;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'revoked_at' })
  revokedAt!: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'revoked_reason' })
  revokedReason!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'revoked_by' })
  revokedBy!: string | null;
}

export default Session;
