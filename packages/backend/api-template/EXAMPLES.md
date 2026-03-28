# API Template Examples

Bu dosya, `@boilerplate/shared-backend` base class'larını nasıl extend edeceğinizi gösterir.

## Entity Oluşturma

```typescript
// src/models/product.entity.ts
import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@boilerplate/shared-backend';

@Entity('products')
export class Product extends BaseEntity {
  @Index()
  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: number;

  @Column({ type: 'int', default: 0 })
  stock!: number;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;
}
```

## Service Oluşturma

`BaseService` full-text search dahil gelişmiş özelliklere sahiptir.

```typescript
// src/services/product.service.ts
import { Repository } from 'typeorm';
import { BaseService } from '@boilerplate/shared-backend';
import { AppDataSource } from '../config/database';
import { Product } from '../models/product.entity';

export class ProductService extends BaseService<Product> {
  constructor() {
    // Repository'yi constructor'da al
    super(
      AppDataSource.getRepository(Product),
      ['category'], // publicRelations - public endpoint'lerde yüklenebilir
      {
        // Full-text search config (opsiyonel)
        vectorColumn: 'search_vector',
        fields: [
          { column: 'name', weight: 'A' },
          { column: 'description', weight: 'B' },
        ],
        language: 'simple',
      },
    );
  }

  // Domain-specific metodlar
  async findByName(name: string): Promise<Product | null> {
    return this.findOne({ name });
  }

  async findActive(): Promise<Product[]> {
    return this.findAll({ isActive: true });
  }

  async updateStock(id: string, quantity: number): Promise<Product | null> {
    const product = await this.findById(id);
    if (!product) return null;

    product.stock += quantity;
    return this.repository.save(product);
  }
}

export default new ProductService();
```

### BaseService Özellikleri

`BaseService` şu public-safe metodları sağlar:

| Metod                                               | Açıklama                      |
| --------------------------------------------------- | ----------------------------- |
| `findAllPublic(where?, relations?)`                 | Public-safe liste             |
| `findByIdPublic(id, relations?)`                    | Public-safe ID ile bul        |
| `findOnePublic(where, relations?)`                  | Public-safe tek kayıt         |
| `paginatePublic(options, where?, relations?)`       | Public-safe sayfalama         |
| `paginateCursorPublic(options, where?, relations?)` | Public-safe cursor pagination |
| `findByIdsPublic(ids, relations?)`                  | Public-safe çoklu ID          |

Ve internal metodlar:

| Metod                                 | Açıklama                  |
| ------------------------------------- | ------------------------- |
| `create(data)`                        | Yeni kayıt oluştur        |
| `updateById(id, data)`                | ID ile güncelle           |
| `softDelete(id)`                      | Soft delete               |
| `hardDelete(id)`                      | Kalıcı silme              |
| `restore(id)`                         | Soft delete'i geri al     |
| `fullTextSearch(options, pagination)` | tsvector full-text search |

## Controller Oluşturma

```typescript
// src/controllers/product.controller.ts
import { RequestHandler } from 'express';
import { StatusCodes } from 'http-status-codes';
import { BaseController } from '@boilerplate/shared-backend';
import { ApiError } from '@boilerplate/shared-backend';
import { Product } from '../models/product.entity';
import ProductService from '../services/product.service';

class ProductController extends BaseController<Product> {
  constructor() {
    super(ProductService);

    // Security: İzin verilen sortBy alanları
    this.allowedSortFields = ['id', 'name', 'price', 'createdAt', 'updatedAt'];

    // Security: İzin verilen select alanları (boş = hepsi)
    this.allowedSelectFields = ['id', 'name', 'description', 'price', 'stock', 'isActive'];
  }

  // Domain-specific handler'lar
  findActive: RequestHandler = async (_req, res) => {
    try {
      const products = await (this.service as typeof ProductService).findActive();
      res.status(StatusCodes.OK).json(products);
    } catch (error: any) {
      res.status(StatusCodes.BAD_REQUEST).json({
        message: error?.message || 'Failed to find active products',
      });
    }
  };

  updateStock: RequestHandler = async (req, res) => {
    try {
      const id = req.params['id'];
      const { quantity } = req.body;

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json({ message: 'ID is required' });
        return;
      }

      const product = await (this.service as typeof ProductService).updateStock(id, quantity);
      if (!product) {
        res.status(StatusCodes.NOT_FOUND).json({ message: 'Product not found' });
        return;
      }

      res.status(StatusCodes.OK).json(product);
    } catch (error: any) {
      res.status(StatusCodes.BAD_REQUEST).json({
        message: error?.message || 'Failed to update stock',
      });
    }
  };
}

export default new ProductController();
```

### BaseController Endpoint'leri

`BaseController` şu handler'ları sağlar:

| Handler          | HTTP                  | Açıklama                |
| ---------------- | --------------------- | ----------------------- |
| `list`           | GET /                 | Public-safe liste       |
| `paginate`       | GET /paginated        | Public-safe sayfalama   |
| `cursorPaginate` | GET /cursor           | Cursor-based pagination |
| `findOne`        | GET /one              | Query ile bul           |
| `findById`       | GET /:id              | ID ile bul              |
| `findByIds`      | POST /by-ids          | Çoklu ID ile bul        |
| `create`         | POST /                | Yeni oluştur            |
| `updateById`     | PUT/PATCH /:id        | Güncelle                |
| `deleteById`     | DELETE /:id           | Soft delete             |
| `hardDeleteById` | DELETE /:id/permanent | Kalıcı sil              |
| `restore`        | POST /:id/restore     | Geri al                 |
| `bulkSoftDelete` | POST /bulk-delete     | Toplu soft delete       |
| `bulkRestore`    | POST /bulk-restore    | Toplu geri al           |
| `getMeta`        | GET /meta             | İzin verilen alanlar    |

## Router Oluşturma

```typescript
// src/routes/product.routes.ts
import { Router } from 'express';
import { BaseRouter } from '@boilerplate/shared-backend';
import ProductController from '../controllers/product.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateQuery, validateParams } from '../middlewares/validation.middleware';
import { commonValidation } from '../validations/common.validation';

class ProductRouter extends BaseRouter {
  constructor() {
    super({
      authenticate,
      authorize: (roles) => authorize(roles),
    });
    this.initRoutes();
  }

  private initRoutes() {
    // Public routes
    this.router.get('/active', ProductController.findActive);
    this.router.get(
      '/paginated',
      validateQuery(commonValidation.pagination),
      ProductController.paginate,
    );

    // Protected routes
    this.createProtectedRoutes((router, auth) => {
      router.get('/', auth, ProductController.list);
      router.get('/:id', auth, validateParams(commonValidation.id), ProductController.findById);
      router.post('/', auth, ProductController.create);
      router.patch('/:id', auth, validateParams(commonValidation.id), ProductController.updateById);
      router.patch(
        '/:id/stock',
        auth,
        validateParams(commonValidation.id),
        ProductController.updateStock,
      );
      router.delete('/:id', auth, ProductController.deleteById);
    });
  }
}

export default new ProductRouter().router;
```

## Route'u Kaydetme

```typescript
// src/routes/index.ts
import { Router, type IRouter } from 'express';
import productRoutes from './product.routes';

const router: IRouter = Router();

router.use('/products', productRoutes);

export { router as routes };
```

## Validation Oluşturma

```typescript
// src/validations/product.validation.ts
import { z } from 'zod';

export const productValidation = {
  create: z.object({
    name: z.string().min(1).max(255),
    description: z.string().optional(),
    price: z.number().positive(),
    stock: z.number().int().min(0).optional(),
  }),

  update: z.object({
    name: z.string().min(1).max(255).optional(),
    description: z.string().optional(),
    price: z.number().positive().optional(),
    stock: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),

  updateStock: z.object({
    quantity: z.number().int(),
  }),
};
```

## MongoDB Kullanımı

MongoDB için `BaseMongoService` ve `BaseMongoController` kullanın:

```typescript
// src/services/product.service.ts
import { BaseMongoService } from '@boilerplate/shared-backend';
import { Product, ProductDocument } from '../models/product.schema';

export class ProductService extends BaseMongoService<ProductDocument> {
  constructor() {
    super(Product, { collation: { locale: 'tr' } });
  }

  async findActive(): Promise<ProductDocument[]> {
    return this.find({ isActive: true });
  }
}
```

## Full-Text Search

PostgreSQL tsvector kullanarak full-text search:

```typescript
// Service'de full-text search config ile
const results = await productService.fullTextSearch(
  {
    query: 'laptop',
    prefixMatch: true,
    includeRank: true,
    includeHeadline: true,
  },
  { page: 1, limit: 20 },
);
```

Migration için:

```typescript
import { generateFullTextSearchMigration } from '@boilerplate/shared-backend';

const migration = generateFullTextSearchMigration({
  tableName: 'products',
  vectorColumnName: 'search_vector',
  fields: [
    { column: 'name', weight: 'A' },
    { column: 'description', weight: 'B' },
  ],
  language: 'simple',
});

// up() içinde: migration.up
// down() içinde: migration.down
```

## Import Özeti

```typescript
// Base classes
import {
  BaseEntity,
  BaseService,
  BaseController,
  BaseRouter,
  // MongoDB
  BaseMongoService,
  BaseMongoController,
  // Full-text search
  generateFullTextSearchMigration,
  // Types
  PaginationOptions,
  CursorPaginationOptions,
} from '@boilerplate/shared-backend';

// Errors
import { ApiError } from '@boilerplate/shared-backend';

// Types
import { User, UserRole, UserStatus } from '@boilerplate/types';

// Validation
import { idParamSchema, paginatedQuerySchema } from '@boilerplate/shared-validation';
```
