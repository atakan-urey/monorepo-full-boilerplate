# Test Templates

This directory contains test configuration templates and utilities for different platforms.

## Directory Structure

```
tests/templates/
├── backend/              # Node.js/NestJS backend tests
│   ├── jest.config.js    # Unit test config
│   ├── jest.config.integration.js  # Integration test config
│   ├── setup/            # Test setup files (Testcontainers)
│   ├── integration/      # Integration test examples
│   ├── security/         # Security test templates (XSS, auth bypass, rate limit)
│   ├── examples/         # Advanced test patterns (property-based)
│   └── utils/            # Test utilities
├── frontend/             # React/Next.js frontend tests
│   ├── vitest.config.ts  # Vitest configuration
│   ├── setup/            # Test setup (MSW lifecycle)
│   ├── msw/              # Mock Service Worker handlers
│   ├── examples/         # Test patterns (accessibility, SSR)
│   └── utils/            # Test utilities
├── e2e/                  # End-to-end tests (Playwright)
│   ├── playwright.config.ts
│   ├── visual-regression.e2e.ts  # Visual regression tests
│   ├── accessibility.e2e.ts      # Accessibility E2E (axe-core)
│   └── fixtures/         # Test fixtures
├── contract/             # Contract tests (Pact)
│   ├── pact-config.ts    # Shared Pact configuration
│   ├── consumer/         # Consumer contract tests
│   ├── provider/         # Provider verification
│   └── pacts/            # Generated pact files
└── mobile/               # React Native tests
    ├── jest.config.js
    └── examples/         # Performance benchmarks
```

## Quick Start

### Backend Tests (Jest + Testcontainers)

```bash
# Unit tests
pnpm test

# Integration tests (requires Docker)
pnpm test:integration

# Coverage
pnpm test:coverage
```

### Frontend Tests (Vitest + Testing Library)

```bash
# Run tests
pnpm test

# Watch mode
pnpm test:watch

# UI mode
pnpm test:ui
```

### E2E Tests (Playwright)

```bash
# Install browsers
pnpm exec playwright install

# Run tests
pnpm e2e

# UI mode
pnpm e2e:ui

# Generate tests
pnpm exec playwright codegen

# Update visual regression snapshots
pnpm exec playwright test --update-snapshots
```

### Contract Tests (Pact)

```bash
# Consumer tests (generate pacts)
pnpm test:contract:consumer

# Provider verification
pnpm test:contract:provider

# Publish pacts to broker
pnpm pact:publish
```

### Visual Regression Tests

```bash
# Run visual regression tests
pnpm exec playwright test visual-regression.e2e.ts

# Update baseline screenshots
pnpm exec playwright test --update-snapshots
```

## Testcontainers

Integration tests use Testcontainers for real database instances:

- **PostgreSQL 16** - Relational database
- **MongoDB 7** - Document database
- **Redis 7** - Cache & sessions
- **Kafka (KRaft)** - Message broker

Containers are started automatically in `global-setup.ts` and stopped in `global-teardown.ts`.

### Security Tests

```bash
# Run security test templates
pnpm test:security
```

Templates: `backend/security/injection.test.ts`, `auth-bypass.test.ts`, `rate-limit.test.ts`

### Accessibility Tests

```bash
# Component-level (jest-axe + Vitest)
pnpm test:a11y

# E2E (axe-core + Playwright)
pnpm exec playwright test accessibility.e2e.ts
```

### Property-Based Tests (fast-check)

```bash
# Run property-based tests
jest --testPathPattern=property-based
```

Template: `backend/examples/property-based.test.ts`

### MSW (Mock Service Worker)

Frontend tests use MSW for network-level API mocking instead of `global.fetch = vi.fn()`.

- Handlers: `frontend/msw/handlers.ts`
- Server: `frontend/msw/server.ts`
- Per-test overrides: `server.use(errorHandlers.products500)`

### Mobile Performance Tests

```bash
# Run mobile performance benchmarks
jest --testPathPattern=performance
```

Template: `mobile/examples/performance.test.tsx`

## Best Practices

1. **Naming**: Use `.test.ts` for unit tests, `.integration.test.ts` for integration tests
2. **Isolation**: Each test should be independent
3. **Mocking**: Mock external services in unit tests, use real services in integration tests
4. **Coverage**: Aim for **80%+ coverage** on critical paths (threshold enforced)
5. **CI/CD**: Run unit tests on every PR, integration tests on merge to main
6. **Contract Testing**: Use Pact for API contracts between services
7. **Visual Regression**: Take screenshots of critical UI components
8. **Security**: Run injection and auth-bypass tests against every API endpoint
9. **Accessibility**: Scan all pages with axe-core (WCAG 2.1 AA)
10. **Property-Based**: Use fast-check for validation schemas and pure functions

## Coverage Thresholds

Current thresholds (enforced in CI):

| Metric     | Backend | Frontend |
| ---------- | ------- | -------- |
| Branches   | 80%     | 80%      |
| Functions  | 80%     | 80%      |
| Lines      | 80%     | 80%      |
| Statements | 80%     | 80%      |
