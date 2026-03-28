/**
 * Permission Entity (TypeORM)
 *
 * Represents atomic CASL permissions.
 * Combination of action + subject must be unique.
 */

import {
  Entity,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryGeneratedColumn,
  Unique,
  Index,
} from 'typeorm';
import type { PermissionAction, PermissionSubject } from '../casl/ability.types';

@Entity('permissions')
@Unique(['action', 'subject'])
export class Permission {
  /**
   * Unique identifier (UUID v4)
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /**
   * CASL action (create, read, update, delete, manage)
   */
  @Column({ type: 'varchar', length: 20 })
  @Index()
  action!: PermissionAction;

  /**
   * CASL subject (User, Role, etc.)
   */
  @Column({ type: 'varchar', length: 50 })
  @Index()
  subject!: PermissionSubject;

  /**
   * Human-readable title for UI
   */
  @Column({ type: 'varchar', length: 100, nullable: true })
  title!: string | null;

  /**
   * Human-readable description
   */
  @Column({ type: 'varchar', length: 255, nullable: true })
  description!: string | null;

  /**
   * Optional CASL conditions (e.g., { ownerId: "${user.id}" })
   * Stored as JSON for advanced permission rules
   */
  @Column({ type: 'jsonb', nullable: true })
  conditions!: Record<string, unknown> | null;

  /**
   * Permission group for UI organization
   * e.g., "administrator", "customer", "content"
   */
  @Column({ type: 'varchar', length: 50, nullable: true })
  @Index()
  group!: string | null;

  /**
   * Creation timestamp
   */
  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;

  /**
   * Last update timestamp
   */
  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt!: Date;
}
