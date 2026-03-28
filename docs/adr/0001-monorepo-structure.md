# Monorepo Structure with pnpm Workspaces

- **Status:** Accepted
- **Date:** 2024-01-01
- **Decision Makers:** Core Team
- **Consulted:** Backend Team, Frontend Team, DevOps Team
- **Informed:** All Engineering

## Context and Problem Statement

We need to organize our codebase to support multiple applications (API, Web, Mobile) with shared code. How should we structure the repository to maximize code reuse while maintaining clear boundaries?

## Decision Drivers

- **Code Reuse:** Share types, utilities, and components across applications
- **Developer Experience:** Easy to navigate and understand the codebase
- **Build Performance:** Fast, incremental builds
- **Deployment Independence:** Deploy applications independently
- **Tooling Consistency:** Unified linting, testing, and formatting

## Considered Options

1. **Monorepo with pnpm Workspaces**
2. **Polyrepo (Separate Repositories)**
3. **Monorepo with Lerna/Nx**

## Decision Outcome

**Chosen option:** "Monorepo with pnpm Workspaces", because it provides the best balance between code sharing and simplicity, with excellent performance and native TypeScript support.

### Consequences

**Good:**

- Single source of truth for all code
- Easy to share types and utilities
- Atomic commits across packages
- Simplified dependency management
- Fast installs with pnpm's content-addressable storage

**Bad:**

- Larger repository size over time
- CI/CD complexity for selective builds
- Potential for tight coupling if not careful

**Neutral:**

- Learning curve for developers new to monorepos

## Validation

- Measure build times (target: < 2 min for affected packages)
- Track code duplication metrics (target: < 5%)
- Monitor CI pipeline duration
- Survey developer satisfaction quarterly

## Pros and Cons of the Options

### Monorepo with pnpm Workspaces

Native pnpm workspace support with `pnpm-workspace.yaml`.

```yaml
packages:
  - 'packages/*'
  - 'packages/backend/*'
  - 'packages/frontend/*'
  - 'packages/shared/*'
```

**Pros:**

- Fast installs (content-addressable storage)
- Native workspace protocol (`workspace:*`)
- Strict dependency resolution
- Efficient disk usage
- Built-in filtering (`pnpm --filter`)

**Cons:**

- Less common than npm/yarn (smaller ecosystem)
- Some tools may not fully support pnpm

### Polyrepo (Separate Repositories)

Each package in its own repository with versioned dependencies.

**Pros:**

- Clear ownership boundaries
- Independent versioning
- Simpler CI per repo

**Cons:**

- Difficult to share code
- Version synchronization issues
- More complex dependency management
- Cross-repo changes require multiple PRs

### Monorepo with Lerna/Nx

Monorepo with additional orchestration tools.

**Pros:**

- Powerful task orchestration
- Affected-based builds
- Remote caching (Nx Cloud)

**Cons:**

- Additional abstraction layer
- More configuration complexity
- Lock-in to specific tooling
- pnpm workspaces already provide most features

## Structure

```
my-boilerplates/
├── packages/
│   ├── backend/
│   │   └── api-template/     # Express API
│   ├── frontend/
│   │   └── nextjs-template/  # Next.js app
│   ├── mobile/
│   │   └── expo-template/    # React Native
│   └── shared/
│       ├── types/            # Shared TypeScript types
│       ├── utils/            # Shared utilities
│       ├── backend/          # Backend shared (base classes)
│       ├── frontend/         # Frontend shared (components)
│       └── validation/       # Shared validation schemas
├── devops/                   # CI/CD, Docker, K8s
├── config/                   # Shared config (observability)
├── docs/                     # Documentation
└── tests/                    # Test templates
```

## Links

- Supersedes: N/A (initial decision)
- Related: [ADR-0002](./0002-base-class-pattern.md) (depends on shared package structure)

---

## Notes

The structure allows for easy addition of new applications or shared packages. Each shared package should have clear documentation about its purpose and API.
