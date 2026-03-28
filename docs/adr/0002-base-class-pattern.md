# Base Class Pattern for Services and Controllers

- **Status:** Accepted
- **Date:** 2024-01-02
- **Decision Makers:** Backend Team Lead
- **Consulted:** Senior Backend Developers
- **Informed:** Backend Team

## Context and Problem Statement

We need to reduce boilerplate code for common CRUD operations across our backend services. Every entity requires similar operations (create, read, update, delete, pagination, soft delete). How do we standardize these operations while maintaining flexibility?

## Decision Drivers

- **DRY Principle:** Avoid repeating CRUD logic in every service
- **Consistency:** Ensure uniform behavior across all entities
- **Type Safety:** Leverage TypeScript for compile-time checks
- **Flexibility:** Allow customization for entity-specific logic
- **Testability:** Easy to test with predictable behavior

## Considered Options

1. **Base Class Inheritance**
2. **Composition with Mixins**
3. **Higher-Order Functions**
4. **Code Generation**

## Decision Outcome

**Chosen option:** "Base Class Inheritance", because it provides the best balance between code reuse, type safety, and developer familiarity.

### Consequences

**Good:**

- Single point of implementation for common operations
- Strong typing with generics
- Easy to understand inheritance model
- Methods can be overridden for customization
- Clear contract for all services

**Bad:**

- Diamond problem if not careful (mitigated by single inheritance)
- Can become a "god class" if not maintained
- Less flexible than composition for some scenarios

**Neutral:**

- Requires understanding TypeScript generics

## Validation

- Count lines of code per service (target: < 50 for simple CRUD)
- Measure time to implement new entity (target: < 1 hour)
- Track bugs related to CRUD operations (target: zero from base class)

## Pros and Cons of the Options

### Base Class Inheritance

```typescript
// Base class
export abstract class BaseService<T extends BaseEntity> {
  constructor(protected repository: Repository<T>) {}

  async findAll(options?: PaginationOptions): Promise<PaginatedResponse<T>> {}
  async findById(id: string): Promise<T | null> {}
  async create(data: DeepPartial<T>): Promise<T> {}
  async update(id: string, data: DeepPartial<T>): Promise<T> {}
  async delete(id: string): Promise<void> {}
  async softDelete(id: string): Promise<void> {}
}

// Usage
export class UserService extends BaseService<User> {
  constructor(userRepository: Repository<User>) {
    super(userRepository);
  }

  // Custom method
  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({ where: { email } });
  }
}
```

**Pros:**

- Clean, familiar pattern
- Strong typing with generics
- Easy to override methods
- IDE autocomplete works well

**Cons:**

- Single inheritance limit
- Base class changes affect all children

### Composition with Mixins

```typescript
const CrudMixin = <T>(Base: Constructor) =>
  class extends Base {
    findAll() {}
    findById() {}
    // ...
  };

class UserService extends CrudMixin(BaseClass) {}
```

**Pros:**

- Multiple behaviors can be composed
- More flexible

**Cons:**

- TypeScript mixin types are complex
- Less intuitive for developers
- Harder to debug inheritance chain

### Higher-Order Functions

```typescript
const createCrudService = <T>(repository: Repository<T>) => ({
  findAll: () => repository.find(),
  findById: (id) => repository.findOne(id),
  // ...
});
```

**Pros:**

- Functional, no classes
- Easy to test

**Cons:**

- Harder to extend with custom methods
- Less type safety without careful design
- Not idiomatic for ORM-based codebases

### Code Generation

Generate service files from templates.

**Pros:**

- Maximum customization
- No runtime overhead

**Cons:**

- Generated code must be maintained
- Divergence over time
- Harder to update patterns

## Implementation

### Class Hierarchy

```
BaseServiceCore<T>
  │
  ├── BaseService<T>        # TypeORM
  │     └── UserService
  │     └── PostService
  │
  └── BaseMongoService<T>   # Mongoose
        └── CommentService
```

### Key Features

1. **Pagination:** Offset and cursor-based
2. **Soft Delete:** `isDeleted`, `deletedAt` fields
3. **Full-text Search:** tsvector integration
4. **Relations:** Safe populate with whitelist
5. **Filtering:** Query builder for complex filters

### Security Considerations

- `findByIdPublic` / `findAllPublic` for user-facing APIs (limited relations)
- CASL integration for document-level authorization
- Query parameter whitelisting

## Links

- Depends on: [ADR-0001](./0001-monorepo-structure.md) (shared package structure)
- Related: @boilerplate/shared-backend package

---

## Notes

The base class should remain focused on data access. Business logic should be in the extending service classes. Consider extracting very complex operations into separate utility functions.
