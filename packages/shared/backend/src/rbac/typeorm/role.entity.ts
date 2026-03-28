/**
 * Role Entity (TypeORM)
 *
 * Represents a role with assigned permissions.
 * System roles (isSystem=true) cannot be modified or deleted.
 */

import {
  Entity,
  Column,
  ManyToMany,
  JoinTable,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryGeneratedColumn,
  Index,
} from 'typeorm';
import { Permission } from './permission.entity';

// Forward reference to avoid circular dependency
import type { Administrator } from './administrator.entity';

@Entity('roles')
export class Role {
  /**
   * Unique identifier (UUID v4)
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /**
   * Unique role name (e.g., "SuperAdmin", "Moderator")
   */
  @Column({ type: 'varchar', length: 50, unique: true })
  @Index()
  name!: string;

  /**
   * Unique role key for programmatic access (e.g., "super_admin")
   */
  @Column({ type: 'varchar', length: 50, unique: true })
  @Index()
  key!: string;

  /**
   * Role description
   */
  @Column({ type: 'varchar', length: 255, nullable: true })
  description!: string | null;

  /**
   * System role flag - cannot be modified or deleted if true
   * SuperAdmin is always a system role
   */
  @Column({ type: 'boolean', default: false, name: 'is_system' })
  isSystem!: boolean;

  /**
   * Role group for categorization
   * e.g., "administrator", "customer"
   */
  @Column({ type: 'varchar', length: 50, nullable: true })
  @Index()
  group!: string | null;

  /**
   * Permissions assigned to this role (eager loaded for CASL)
   */
  @ManyToMany(() => Permission, { eager: true })
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions!: Permission[];

  /**
   * Administrators with this role
   */
  @OneToMany('Administrator', 'role')
  administrators!: Administrator[];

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
