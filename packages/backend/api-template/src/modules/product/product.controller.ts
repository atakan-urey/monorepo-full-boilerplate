import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { NestBaseController, Public } from '@boilerplate/shared-backend/nestjs';
import { Product } from '../../models/product.entity';
import { ProductService } from './product.service';

/**
 * Product Controller
 *
 * Public routes:
 *   GET /products           - List all products
 *   GET /products/paginated - Paginated list with search and sorting
 *   GET /products/:id       - Get product by ID
 *
 * Protected routes (require authentication via global AuthGuard):
 *   POST /products          - Create a new product
 *   PUT /products/:id       - Update a product by ID
 *   DELETE /products/:id    - Soft delete a product by ID
 *
 * Inherits bulk operations and cursor pagination from NestBaseController.
 */
@Controller('products')
@ApiTags('Products')
export class ProductController extends NestBaseController<Product> {
  protected override service: ProductService;

  protected override allowedSortFields = [
    'id',
    'name',
    'price',
    'stock',
    'status',
    'createdAt',
    'updatedAt',
  ];

  constructor(service: ProductService) {
    super();
    this.service = service;
  }

  // Public read endpoints -- override base methods to add @Public()

  @Public()
  @Get()
  override async list(@Query('relations') relations?: string) {
    return super.list(relations);
  }

  @Public()
  @Get('paginated')
  override async paginate(@Query() query: Record<string, string>) {
    return super.paginate(query);
  }

  @Public()
  @Get(':id')
  override async findById(@Param('id') id: string, @Query('relations') relations?: string) {
    return super.findById(id, relations);
  }

  // Protected write endpoints: create, updateById, deleteById
  // are inherited from NestBaseController and protected by the global AuthGuard.
}
