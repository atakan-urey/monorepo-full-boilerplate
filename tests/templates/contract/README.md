# Contract Testing with Pact

Consumer-Driven Contract Testing for microservices.

## Overview

Contract testing ensures that services can communicate correctly without running full E2E tests.
The **consumer** (e.g., frontend) defines what it expects from the **provider** (e.g., backend API).

## Structure

```
contract/
├── README.md
├── consumer/           # Consumer-side tests
│   ├── user-api.pact.ts
│   └── auth-api.pact.ts
├── provider/           # Provider verification
│   └── verify-provider.ts
├── pacts/              # Generated Pact files (JSON)
│   └── .gitkeep
└── pact-config.ts      # Shared configuration
```

## Quick Start

### 1. Install Dependencies

```bash
pnpm add -D @pact-foundation/pact @pact-foundation/pact-core
```

### 2. Consumer Test (Frontend/Mobile)

Define what the consumer expects from the API:

```typescript
import { Pact } from '@pact-foundation/pact';
import { userApiClient } from '../src/api/user';

const provider = new Pact({
  consumer: 'WebApp',
  provider: 'UserService',
  port: 1234,
});

describe('User API Contract', () => {
  beforeAll(() => provider.setup());
  afterAll(() => provider.finalize());
  afterEach(() => provider.verify());

  it('should get user by id', async () => {
    await provider.addInteraction({
      state: 'user with id 1 exists',
      uponReceiving: 'a request for user 1',
      withRequest: {
        method: 'GET',
        path: '/api/users/1',
      },
      willRespondWith: {
        status: 200,
        body: {
          id: '1',
          email: like('user@example.com'),
          name: like('John Doe'),
        },
      },
    });

    const user = await userApiClient.getUser('1');
    expect(user.id).toBe('1');
  });
});
```

### 3. Provider Verification (Backend)

Verify that the provider satisfies the contract:

```typescript
import { Verifier } from '@pact-foundation/pact';

describe('Pact Verification', () => {
  it('validates the expectations of UserService consumers', async () => {
    const verifier = new Verifier({
      providerBaseUrl: 'http://localhost:3000',
      pactUrls: ['./pacts/webapp-userservice.json'],
      // Or use Pact Broker
      // pactBrokerUrl: "https://your-pact-broker.com",
      providerVersion: process.env.GIT_COMMIT || 'local',
      publishVerificationResult: process.env.CI === 'true',
    });

    await verifier.verifyProvider();
  });
});
```

### 4. Run Tests

```bash
# Run consumer tests (generates pact files)
pnpm test:contract:consumer

# Run provider verification
pnpm test:contract:provider
```

## CI/CD Integration

### GitHub Actions Example

```yaml
# Consumer Pipeline
- name: Run Contract Tests (Consumer)
  run: pnpm test:contract:consumer

- name: Publish Pacts to Broker
  run: pnpm pact:publish
  env:
    PACT_BROKER_TOKEN: ${{ secrets.PACT_BROKER_TOKEN }}

# Provider Pipeline
- name: Verify Pacts (Provider)
  run: pnpm test:contract:provider
```

## Best Practices

1. **Consumer First**: Always write consumer tests first
2. **State Management**: Use `providerStates` to set up test data
3. **Pact Broker**: Use a centralized broker for team collaboration
4. **CI Integration**: Run on every PR, block deployments on failure
5. **Versioning**: Tag pacts with git commit/version

## When to Use

✅ Use Contract Testing when:

- Multiple consumers depend on an API
- Teams work independently on frontend/backend
- You want to reduce E2E test scope

❌ Don't use when:

- Single consumer (just use integration tests)
- API is still rapidly changing
