# Database Schema Documentation

This directory contains auto-generated database schema documentation.

## Files

- `schema.mmd` - Mermaid ERD diagram of the database schema
- `schema.svg` - SVG version of the diagram (if generated)

## Generating the Diagram

```bash
# Generate Mermaid diagram
pnpm db:diagram

# Generate with custom output directory
pnpm db:diagram --output ./docs/database

# Generate SVG (requires mermaid-cli)
pnpm db:diagram --format svg

# Include abstract base entities
pnpm db:diagram --include-abstract
```

## Viewing the Diagram

### VS Code

Install the [Mermaid Preview](https://marketplace.visualstudio.com/items?itemName=vstirbu.vscode-mermaid-preview) extension.

### Online

1. Open [Mermaid Live Editor](https://mermaid.live)
2. Paste the contents of `schema.mmd`

### CLI

```bash
# Install mermaid-cli globally
npm install -g @mermaid-js/mermaid-cli

# Generate SVG
mmdc -i schema.mmd -o schema.svg

# Generate PNG
mmdc -i schema.mmd -o schema.png
```

## Entity Patterns

### TypeORM Entities

Located in `packages/backend/*/src/entities/`:

```typescript
@Entity('users')
export class User extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @OneToMany(() => Post, (post) => post.author)
  posts: Post[];
}
```

### Mongoose Schemas

Located in `packages/backend/*/src/schemas/`:

```typescript
const UserSchema = new Schema({
  email: { type: String, required: true, unique: true },
  posts: [{ type: Schema.Types.ObjectId, ref: 'Post' }],
});
```

## Base Entity

All TypeORM entities should extend `BaseEntity` from `@boilerplate/shared-backend`:

```typescript
import { BaseEntity } from '@boilerplate/shared-backend';

@Entity('users')
export class User extends BaseEntity {
  // BaseEntity provides: id, createdAt, updatedAt, isDeleted, deletedAt

  @Column()
  email: string;
}
```

## Naming Conventions

| Type          | Convention               | Example                  |
| ------------- | ------------------------ | ------------------------ |
| Entity class  | PascalCase singular      | `User`, `BlogPost`       |
| Table name    | snake_case plural        | `users`, `blog_posts`    |
| Column name   | camelCase                | `firstName`, `createdAt` |
| Relation name | camelCase                | `posts`, `author`        |
| Index name    | `idx_{table}_{columns}`  | `idx_users_email`        |
| Foreign key   | `fk_{table}_{ref_table}` | `fk_posts_users`         |

## Relationships

### One-to-One

```typescript
@OneToOne(() => Profile)
@JoinColumn()
profile: Profile;
```

### One-to-Many / Many-to-One

```typescript
// User side (one)
@OneToMany(() => Post, (post) => post.author)
posts: Post[];

// Post side (many)
@ManyToOne(() => User, (user) => user.posts)
author: User;
```

### Many-to-Many

```typescript
@ManyToMany(() => Tag)
@JoinTable({
  name: 'post_tags',
  joinColumn: { name: 'post_id' },
  inverseJoinColumn: { name: 'tag_id' },
})
tags: Tag[];
```

## Migrations

See the [Migration Guide](../runbook/README.md#database-migrations) for migration workflows.
