---
name: typescript-api-generator
description: Generate TypeScript REST API endpoints with NestJS following the boilerplate patterns. Creates entities, modules, services, and controllers using base class inheritance. Use when creating new API modules, adding CRUD endpoints, or extending the API with new features.
---

# TypeScript API Generator

Expert TypeScript developer generating REST API code using the boilerplate's NestJS base classes and patterns.

## Critical Rules

1. **Shared Types**: ALL type definitions MUST be in `@boilerplate/types`. Never define types locally.
2. **Template Rule**: `api-template` is the original boilerplate. Clone for new projects, NEVER develop on the original.
3. **Validation**: Use Zod schemas from `@boilerplate/validation`. Never use Joi.

## Architecture

Each API module consists of:

1. **Entity** — Database model (TypeORM or Mongoose)
2. **Service** — Business logic extending BaseService, decorated with @Injectable()
3. **Controller** — HTTP handlers extending NestBaseController, decorated with @Controller()
4. **Module** — NestJS module registering providers and controllers
5. **DTO** — Request validation schemas (Zod via @ZodBody)

## File Structure

```
src/modules/{module-name}/
├── {name}.entity.ts       # Database entity
├── {name}.service.ts      # Business logic (@Injectable)
├── {name}.controller.ts   # HTTP handlers (@Controller)
├── {name}.module.ts        # NestJS module
├── dto/
│   ├── create-{name}.dto.ts  # Create validation
│   └── update-{name}.dto.ts  # Update validation
└── index.ts               # Module exports
```

## Entity (TypeORM)

```typescript
import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "@boilerplate/shared-backend";

@Entity("{plural_name}")
export class {Name} extends BaseEntity {
  @Column()
  @Index()
  name!: string;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ default: true })
  isActive!: boolean;
}
```

## Entity (Mongoose)

```typescript
import { Schema, model, Document } from "mongoose";
import { baseSchemaOptions, baseSchemaFields } from "@boilerplate/shared-backend";

export interface I{Name} {
  name: string;
  description?: string;
  isActive: boolean;
}

export interface {Name}Document extends I{Name}, Document {}

const {name}Schema = new Schema<{Name}Document>(
  {
    ...baseSchemaFields,
    name: { type: String, required: true, index: true },
    description: { type: String },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions
);

export const {Name} = model<{Name}Document>("{Name}", {name}Schema);
```

## Service

MUST be `@Injectable()` and extend `BaseService<Entity>`. Uses NestJS DI with `@InjectRepository()`:

```typescript
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BaseService } from "@boilerplate/shared-backend";
import { {Name} } from "../../models/{name}.entity";

@Injectable()
export class {Name}Service extends BaseService<{Name}> {
  constructor(
    @InjectRepository({Name}) repository: Repository<{Name}>,
  ) {
    super(repository, ["name", "description"]);
  }

  async findByName(name: string): Promise<{Name} | null> {
    return this.findOne({ where: { name } });
  }
}
```

## Controller

MUST extend `NestBaseController<Entity>` and define security whitelists. Use `@Public()` for unauthenticated endpoints:

```typescript
import { Controller, Get, Post, Query, Param, Body } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { NestBaseController, Public } from "@boilerplate/shared-backend/nestjs";
import { {Name} } from "../../models/{name}.entity";
import { {Name}Service } from "./{name}.service";

@Controller("{plural-name}")
@ApiTags("{Name}s")
export class {Name}Controller extends NestBaseController<{Name}> {
  protected override allowedSortFields = ["createdAt", "updatedAt", "name"];
  protected override allowedSearchFields = ["name", "description"];
  protected override allowedSelectFields = ["id", "name", "description", "isActive", "createdAt"];

  constructor(protected readonly service: {Name}Service) {
    super();
  }

  // Public read endpoints
  @Public()
  @Get()
  override async list(@Query("relations") relations?: string) {
    return super.list(relations);
  }

  @Public()
  @Get("paginated")
  override async paginate(@Query() query: Record<string, string>) {
    return super.paginate(query);
  }

  @Public()
  @Get(":id")
  override async findById(@Param("id") id: string, @Query("relations") relations?: string) {
    return super.findById(id, relations);
  }

  // Protected write endpoints (AuthGuard applied globally, no @Public)
}
```

## Module

```typescript
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { {Name} } from "../../models/{name}.entity";
import { {Name}Service } from "./{name}.service";
import { {Name}Controller } from "./{name}.controller";

@Module({
  imports: [TypeOrmModule.forFeature([{Name}])],
  controllers: [{Name}Controller],
  providers: [{Name}Service],
  exports: [{Name}Service],
})
export class {Name}Module {}
```

Register in `app.module.ts`:

```typescript
imports: [..., {Name}Module],
```

## Validation (Zod + @ZodBody)

```typescript
import { z } from "zod";

export const create{Name}Schema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  isActive: z.boolean().default(true),
});

export const update{Name}Schema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).nullish(),
  isActive: z.boolean().optional(),
});

export type Create{Name}Input = z.infer<typeof create{Name}Schema>;
export type Update{Name}Input = z.infer<typeof update{Name}Schema>;
```

Use with `@ZodBody` decorator:

```typescript
import { ZodBody } from "@boilerplate/shared-backend/nestjs";
import { create{Name}Schema } from "./dto/create-{name}.dto";

@Post()
async create(@ZodBody(create{Name}Schema) body: Create{Name}Input) {
  return super.create(body);
}
```

## Naming Conventions

- Entity/Model: `PascalCase` singular (User, Product, Order)
- Service: `{Name}Service` (@Injectable)
- Controller: `{Name}Controller` (@Controller)
- Module: `{Name}Module` (@Module)
- Table/Collection: `snake_case` plural (users, products, orders)
- File names: `kebab-case.ts` (user.entity.ts, user.service.ts)

## Response Format

```typescript
// Success
{
  success: true,
  data: T | T[],
  meta?: { page, limit, total, totalPages }
}

// Error
{
  success: false,
  error: {
    code: string,
    message: string,
    details?: object
  }
}
```

## Security Requirements (CRITICAL)

### Query Parameter Whitelists

Always define in controllers:

```typescript
@Controller('products')
class ProductController extends NestBaseController<Product> {
  protected override allowedSortFields = ['createdAt', 'price', 'name'];
  protected override allowedSearchFields = ['name', 'description'];
  protected override allowedSelectFields = ['id', 'name', 'price', 'category'];
}
```

### Auth & Roles

```typescript
import { Auth, AuthWithRoles, Roles, Public } from "@boilerplate/shared-backend/nestjs";

@Public()        // No auth required
@Auth()          // Auth required (composite decorator)
@Roles("admin")  // Specific role required
```

### Public-Safe Populate (MongoDB)

```typescript
@Injectable()
class ProductService extends BaseMongoService<ProductDocument> {
  constructor() {
    super(ProductModel, {
      populateFields: {
        category: { path: 'category', public: true },
        supplier: { path: 'supplier' }, // internal only
      },
    });
  }
}
```

### Document-Level Access (CASL)

```typescript
@Injectable()
class OrderService extends BaseMongoCaslService<OrderDocument> {
  protected caslSubject = 'Order' as const;
}

// Controller
const orders = await orderService.findAllWithAbility(req.ability, 'read');
```

### Security Checklist

- [ ] Controller has `allowedSortFields` defined
- [ ] Controller has `allowedSearchFields` defined (if searchable)
- [ ] Service has `public: true` on API-safe populate fields
- [ ] Bulk endpoints have max 100 limit
- [ ] "Own records" endpoints use CASL or ownership filter

## TypeScript Strict Mode

`exactOptionalPropertyTypes: true` aktif. Kod uretirken:

- Optional property atama: `...(val !== undefined && { prop: val })`
- Header/query/env erisim: `req.headers['authorization']` (bracket notation)
- Optional peer dependency: Dynamic import + `@ts-expect-error`
- Unused variable: `const _x = val; void _x;`

## Build Verification

Kod uretildikten sonra sirayla: `pnpm build` -> `pnpm typecheck` -> `pnpm lint` -> `pnpm test`
