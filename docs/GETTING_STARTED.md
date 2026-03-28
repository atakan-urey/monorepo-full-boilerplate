# Getting Started Guide

Welcome to the Enterprise Monorepo Boilerplate! This guide will help you set up your development environment and create your first application.

## Prerequisites

Before you begin, ensure you have the following installed:

| Tool    | Version   | Installation                        |
| ------- | --------- | ----------------------------------- |
| Node.js | >= 18.0.0 | [Download](https://nodejs.org/)     |
| pnpm    | >= 8.0.0  | `npm install -g pnpm`               |
| Docker  | Latest    | [Download](https://www.docker.com/) |
| Git     | Latest    | [Download](https://git-scm.com/)    |

## Quick Start

### Option 1: Interactive Wizard (Recommended)

Run the setup wizard to generate customized configuration files:

```bash
pnpm start:wizard
```

The wizard will ask you about:

- Project name
- Database preference (PostgreSQL, MongoDB, or both)
- Message broker (Kafka, RabbitMQ, or none)
- Search engine (Meilisearch or PostgreSQL tsvector)
- Additional features (GraphQL, WebSocket, Queue, etc.)

### Option 2: Manual Setup

1. **Clone the repository:**

   ```bash
   git clone <repository-url> my-project
   cd my-project
   ```

2. **Copy environment file:**

   ```bash
   cp .env.example .env
   ```

3. **Update environment variables:**
   Edit `.env` and replace all `CHANGE_ME_*` placeholders with actual values.

4. **Start infrastructure:**

   ```bash
   docker-compose up -d
   ```

5. **Install dependencies:**

   ```bash
   pnpm install
   ```

6. **Run the development server:**
   ```bash
   pnpm dev
   ```

## Project Structure

```
my-boilerplates/
├── packages/
│   ├── backend/
│   │   └── api-template/      # Express.js REST API
│   ├── frontend/
│   │   └── nextjs-template/   # Next.js web application
│   ├── mobile/
│   │   └── expo-template/     # React Native mobile app
│   └── shared/
│       ├── backend/           # Shared backend utilities
│       ├── frontend/          # Shared UI components
│       ├── types/             # Shared TypeScript types
│       ├── utils/             # Date utilities (date-fns)
│       ├── validation/        # Zod schemas
│       └── email/             # Email service (Resend)
├── devops/
│   └── ci-cd/gitlab/          # GitLab CI/CD configuration
├── config/
│   └── observability/         # Prometheus, Grafana, Loki
├── tests/
│   └── templates/             # Test templates
├── docs/                      # Documentation
└── scripts/                   # Utility scripts
```

## Available Scripts

| Command             | Description                            |
| ------------------- | -------------------------------------- |
| `pnpm dev`          | Start all services in development mode |
| `pnpm dev:api`      | Start only the backend API             |
| `pnpm dev:web`      | Start only the web frontend            |
| `pnpm build`        | Build all packages                     |
| `pnpm test`         | Run all tests                          |
| `pnpm test:unit`    | Run unit tests                         |
| `pnpm test:e2e`     | Run end-to-end tests                   |
| `pnpm lint`         | Run ESLint                             |
| `pnpm lint:fix`     | Fix linting issues                     |
| `pnpm format`       | Format code with Prettier              |
| `pnpm typecheck`    | Run TypeScript type checking           |
| `pnpm clean`        | Remove build artifacts                 |
| `pnpm start:wizard` | Run the setup wizard                   |
| `pnpm db:diagram`   | Generate database diagram              |

## Configuration

### Environment Variables

All environment variables should be defined in `.env`. Never commit real secrets to version control.

**Key Variables:**

| Variable       | Description                  | Example                                 |
| -------------- | ---------------------------- | --------------------------------------- |
| `NODE_ENV`     | Environment mode             | `development`, `production`             |
| `API_PORT`     | Backend API port             | `4000`                                  |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://...`                        |
| `REDIS_URL`    | Redis connection string      | `redis://...`                           |
| `JWT_SECRET`   | JWT signing secret           | Generate with `openssl rand -base64 32` |

### Database Setup

**PostgreSQL:**

```bash
# Run migrations
pnpm --filter api-template db:migrate

# Generate new migration
pnpm --filter api-template db:migration:generate -n MigrationName

# Seed database
pnpm --filter api-template db:seed
```

**MongoDB:**

```bash
# Seed database
pnpm --filter api-template db:seed:mongo
```

### Docker Services

Start all services:

```bash
docker-compose up -d
```

Start specific services:

```bash
docker-compose up -d postgres redis
```

View logs:

```bash
docker-compose logs -f api
```

Stop services:

```bash
docker-compose down
```

## Feature Modules

### GraphQL (Optional)

Import from `@boilerplate/shared-backend/graphql`:

```typescript
import { createApolloMiddleware, createCrudResolvers } from '@boilerplate/shared-backend/graphql';

// Add to Express
app.use('/graphql', createApolloMiddleware(server));
```

Access GraphQL Playground at `http://localhost:4000/graphql`

### WebSocket (Optional)

Import from `@boilerplate/shared-backend/websocket`:

```typescript
import { createSocketServer, createAuthMiddleware } from '@boilerplate/shared-backend/websocket';

const io = await createSocketServer(httpServer, { cors: corsOptions });
io.use(createAuthMiddleware({ secret: JWT_SECRET }));
```

### Background Jobs (Optional)

Import from `@boilerplate/shared-backend/queue`:

```typescript
import { BaseQueue, BaseWorker, JobScheduler } from '@boilerplate/shared-backend/queue';

class EmailQueue extends BaseQueue<EmailJobData> {
  readonly queueName = 'email';
}
```

Access Bull Board at `http://localhost:4000/admin/queues`

### Feature Flags (Optional)

Import from `@boilerplate/shared-backend/feature-flags`:

```typescript
import {
  FeatureFlagService,
  featureFlagMiddleware,
} from '@boilerplate/shared-backend/feature-flags';

// Check flag
const isEnabled = await flagService.isEnabled('new-feature', { userId });

// Middleware
app.use(featureFlagMiddleware(flagService, ['my-flag']));
```

### A/B Testing (Optional)

Import from `@boilerplate/shared-backend/ab-testing`:

```typescript
import { ExperimentService, AssignmentService } from '@boilerplate/shared-backend/ab-testing';

// Get variant
const variant = await assignmentService.getVariant('experiment-key', { userId });
```

## Development Workflow

### Creating a New API Endpoint

1. **Define types** in `@boilerplate/types`:

   ```typescript
   // packages/shared/types/src/product.ts
   export interface Product {
     id: string;
     name: string;
     price: number;
   }
   ```

2. **Create entity** (TypeORM):

   ```typescript
   // packages/backend/api-template/src/entities/product.entity.ts
   @Entity('products')
   export class ProductEntity extends BaseEntity {
     @Column()
     name: string;

     @Column('decimal')
     price: number;
   }
   ```

3. **Create service**:

   ```typescript
   // packages/backend/api-template/src/services/product.service.ts
   export class ProductService extends BaseService<ProductEntity> {
     constructor() {
       super(ProductEntity);
     }
   }
   ```

4. **Create controller**:

   ```typescript
   // packages/backend/api-template/src/controllers/product.controller.ts
   export class ProductController extends BaseController<ProductEntity> {
     constructor(service: ProductService) {
       super(service);
     }
   }
   ```

5. **Create router**:
   ```typescript
   // packages/backend/api-template/src/routes/product.routes.ts
   const router = Router();
   const controller = new ProductController(new ProductService());
   router.get('/', controller.findAll);
   router.get('/:id', controller.findById);
   router.post('/', controller.create);
   ```

### VS Code Snippets

Use the built-in snippets for faster development:

| Prefix          | Description                         |
| --------------- | ----------------------------------- |
| `bp-entity`     | TypeORM entity with BaseEntity      |
| `bp-service`    | Service extending BaseService       |
| `bp-controller` | Controller extending BaseController |
| `bp-router`     | Express router setup                |
| `bp-test-unit`  | Jest unit test template             |
| `bp-middleware` | Express middleware                  |
| `bp-swagger`    | Swagger JSDoc comment               |

## Testing

### Unit Tests

```bash
pnpm test:unit
```

### Integration Tests

```bash
pnpm test:integration
```

### E2E Tests

```bash
pnpm test:e2e
```

### Test Coverage

```bash
pnpm test:coverage
```

## Observability

### Prometheus Metrics

Access at `http://localhost:4000/metrics`

### Grafana Dashboards

Access at `http://localhost:3001` (admin/admin)

Pre-configured dashboards:

- API Overview
- Database Performance
- Queue Metrics
- Feature Flag Usage
- A/B Testing Results

### Logging

Logs are sent to Loki and can be viewed in Grafana.

## Deployment

### GitLab CI/CD

The pipeline is configured in `devops/ci-cd/gitlab/.gitlab-ci.yml`:

1. **Lint** - Code quality checks
2. **Test** - Unit tests
3. **Integration** - Integration tests with Testcontainers
4. **E2E** - End-to-end tests with Playwright
5. **Build** - Docker image build
6. **Security** - SAST, secret scanning, dependency audit
7. **Deploy** - Staging (auto) / Production (manual)

### Manual Deployment

See `docs/runbook/deployment-checklist.md` for production deployment guidelines.

## Troubleshooting

### Common Issues

**Port already in use:**

```bash
# Find process using port
lsof -i :4000
# Kill process
kill -9 <PID>
```

**Docker containers not starting:**

```bash
# Check logs
docker-compose logs
# Restart
docker-compose down && docker-compose up -d
```

**TypeScript errors after adding types:**

```bash
# Rebuild types package
pnpm --filter @boilerplate/types build
```

**Database connection issues:**

```bash
# Check if container is running
docker ps
# Check container logs
docker logs <container-name>
```

## Next Steps

1. Read the [Architecture Decision Records](./adr/README.md)
2. Review the [API Documentation](http://localhost:4000/api-docs)
3. Check the [Deployment Runbook](./runbook/README.md)
4. Explore the [Test Templates](../tests/templates/)

## Support

- Documentation: `docs/`
- Issues: [GitHub Issues](https://github.com/your-repo/issues)
- Discussions: [GitHub Discussions](https://github.com/your-repo/discussions)
