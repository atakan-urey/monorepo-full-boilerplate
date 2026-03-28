import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '@boilerplate/shared-backend';
import { Product } from '../../models/product.entity';

/**
 * Product Service
 *
 * NestJS injectable that extends BaseService with CRUD + pagination + search.
 * Searchable fields: name, description (for ILIKE search).
 */
@Injectable()
export class ProductService extends BaseService<Product> {
  constructor(@InjectRepository(Product) repository: Repository<Product>) {
    super(repository, ['name', 'description']);
  }
}
