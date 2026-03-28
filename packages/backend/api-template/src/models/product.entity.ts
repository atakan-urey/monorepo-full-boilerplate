import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@boilerplate/shared-backend';

/**
 * Product Entity
 *
 * Example CRUD entity demonstrating the BaseEntity pattern.
 * Includes id (uuid), createdAt, updatedAt, deletedAt from BaseEntity.
 */
@Entity('products')
export class Product extends BaseEntity {
  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price!: number;

  @Column({ type: 'integer', default: 0 })
  stock!: number;

  @Column({ type: 'varchar', length: 50, default: 'draft' })
  status!: string;
}
