# Monorepo Full Boilerplate

Production-ready full-stack TypeScript monorepo boilerplate with **Claude Code AI-assisted development** infrastructure built in.

NestJS + Next.js + React Native/Expo + Docker/K8s -- orchestrated by Turborepo, powered by pnpm workspaces.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Backend** | NestJS, TypeORM, Mongoose, Swagger, Terminus |
| **Frontend (Web)** | Next.js 15+ (App Router), Tailwind CSS, shadcn/ui |
| **Frontend (Dashboard)** | Next.js 16+, MUI 7 |
| **Frontend (SPA)** | React + Vite, React Router, Tailwind CSS |
| **Mobile** | React Native, Expo, NativeWind |
| **Shared** | TypeScript 5.8+ strict mode, Zod validation, date-fns |
| **Email** | Resend + React Email |
| **AI/LLM** | LangGraph, LangChain, multi-provider support |
| **DevOps** | Docker, Kubernetes, GitLab CI/CD, GitHub Actions |
| **Observability** | Prometheus, Grafana, Loki, Alertmanager |
| **Testing** | Jest, Vitest, Playwright, Maestro |

---

## Packages

```
packages/
  backend/
    api-template            # NestJS REST API (TypeORM, Swagger, health checks)
  frontend/
    nextjs-template         # Next.js 15+ App Router (Tailwind + shadcn/ui)
    dashboard-template      # MUI Dashboard (Next.js 16 + MUI 7)
    react-vite-template     # React Vite CSR (React Router + Tailwind)
  mobile/
    expo-template           # React Native Expo (NativeWind)
  shared/
    backend                 # Base classes, configs, messaging, AI, NestJS utilities
    frontend                # MUI component library, theme, hooks, utils
    types                   # Shared TypeScript types (single source of truth)
    utils                   # Date utilities (date-fns)
    email                   # Email service (Resend + React Email)
    validation              # Shared validation schemas (Zod)
    i18n                    # Internationalization (tr/en)
    mobile                  # Shared mobile utilities
```

> **Template Rule:** Packages ending with `-template` are original boilerplate templates. Clone them for new projects, never develop on the original.

---

## Quick Start

```bash
# Install dependencies
pnpm install

# Interactive setup wizard
pnpm start:wizard

# Start all services
pnpm dev

# Or start individually
pnpm dev:api    # Backend only
pnpm dev:web    # Frontend only
```

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all services |
| `pnpm build` | Build all packages |
| `pnpm typecheck` | TypeScript type checking |
| `pnpm test` | Run all tests |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier formatting |
| `pnpm docker:up` | Start Docker services |
| `pnpm db:diagram` | Generate database diagrams |

---

## Claude Code Integration

This boilerplate includes a comprehensive Claude Code AI development infrastructure under the `.claude/` directory. It provides specialized agents, coding rules, skills, hooks, and contexts that guide Claude Code to produce high-quality, consistent code.

### Agents (13)

Specialized AI agents for different domains. All run on Opus for maximum quality.

| Agent | Domain |
|-------|--------|
| `backend-architect` | Architecture decisions, API design, scalability |
| `api-security-audit` | Security analysis, vulnerability detection |
| `refactoring-specialist` | Code structure, SOLID principles, design patterns |
| `figma-design-manager` | Figma MCP design system management |
| `e2e-test-engineer` | E2E tests (curl, Chrome MCP, Maestro) |
| `test-engineer` | Unit/integration tests, coverage strategy |
| `code-reviewer` | Checklist-based code review |
| `frontend-developer` | React/MUI development |
| `mobile-developer` | React Native/Expo development |
| `typescript-pro` | Advanced TypeScript type system |
| `fullstack-developer` | Full-stack development |
| `devops-engineer` | CI/CD, Docker, Kubernetes |
| `db-migration-specialist` | Database migration, schema evolution |

### Rules (12)

Policy files that enforce coding standards automatically.

| Rule | Enforces |
|------|----------|
| `multi-node` | Multi-instance architecture (distributed locks, Redis state, job queues) |
| `shared-types` | All types in `@boilerplate/types`, no local definitions |
| `code-style` | TypeScript 5.8+ strict mode, max 400 lines/file, naming conventions |
| `client-integration` | Backend-first development, mock data forbidden, API service layers |
| `testing` | Unit 80%, Integration 70%, E2E coverage requirements |
| `security` | Client trust boundaries, rate limiting, MFA, API key handling |
| `turkish-text` | Proper Turkish character usage (customizable for your locale) |
| `workflow` | Plan mode, subagent strategy, verification before completion |
| `backend/patterns` | NestJS modules, base class inheritance, TypeORM/Mongoose |
| `frontend/patterns` | Next.js templates, MUI theming, React Query, Zustand |
| `devops/cicd` | GitLab CI stages, security scanning, Docker builds |
| `devops/deploy` | Production deployment infrastructure |

### Skills (12)

Reusable knowledge modules Claude Code can invoke during development.

| Skill | Purpose |
|-------|---------|
| `clean-code` | SOLID principles, anti-patterns, modular code standards |
| `test-driven-development` | TDD workflow (test first, implement, refactor) |
| `test-generator` | Generate comprehensive test suites (unit/integration/E2E) |
| `ui-ux-best-practices` | Modern SaaS UI/UX design patterns |
| `dynamic-ui-patterns` | Wizard flows, state machines, lazy loading |
| `lessons-learned` | Error documentation, root cause analysis, prevention |
| `typescript-api-generator` | Generate NestJS REST API endpoints with base classes |
| `code-reviewer` | Boilerplate-focused code review checklist |
| `webapp-testing` | E2E web testing via Chrome DevTools MCP |
| `i18n-l10n` | Internationalization (backend/frontend/mobile) |
| `search-first` | Search existing solutions before writing new code |
| `backend-frontend-sync` | Type sync, API contract validation |

### Contexts (3)

Pre-configured modes loaded at session start with `@.claude/contexts/{mode}.md`:

| Context | Mode | Hook Profile |
|---------|------|--------------|
| `dev` | Feature development (TDD, search-first, build verification) | standard |
| `review` | Code review (security emphasis, strict quality) | strict |
| `research` | Exploration (read-only, documentation focus) | minimal |

### Hooks (5)

Automated post-tool scripts that run after Claude Code actions:

| Hook | Trigger | Function |
|------|---------|----------|
| `post-edit-format` | After file edit | Auto-format with Prettier |
| `post-edit-typecheck` | After file edit | Run TypeScript type checking |
| `post-edit-console-warn` | After file edit | Detect leftover console.log calls |
| `suggest-compact` | After file edit | Suggest context compaction when needed |
| `pre-git-push-reminder` | Before git push | Remind build/lint/test checklist |

**Hook Profiles** (via `ECC_HOOK_PROFILE` env var):
- `minimal` -- format/typecheck OFF, others ON
- `standard` -- all ON (default)
- `strict` -- all ON with stricter thresholds

### Directory Structure

```
.claude/
  agents/           # 13 specialized AI agent definitions
  rules/            # 12 policy & coding standard files
    backend/        # Backend-specific rules
    frontend/       # Frontend-specific rules
    devops/         # DevOps-specific rules
  skills/           # 12 reusable knowledge modules
  contexts/         # 3 pre-configured session modes
  hooks/            # 5 automated quality scripts
  settings.json     # Hook configuration
  lessons-learned.md
```

---

## DevOps

```
devops/
  docker/           # Dockerfiles (frontend, backend)
  k8s/              # Kubernetes manifests
    base/           # Base configs (secrets, configmap, ingress, redis)
    overlays/       # Environment overrides (dev, staging, production)
  ci-cd/
    github/         # GitHub Actions workflows
    gitlab/         # GitLab CI templates & environments
```

## Observability

```
config/observability/
  alerts/                    # Prometheus alert rules
  alertmanager-templates/    # Alert notification templates
  grafana/
    dashboards/              # Pre-built Grafana dashboards
    provisioning/            # Auto-provisioning configs
  loki/                      # Log aggregation config
```

## Testing

```
tests/
  templates/
    backend/        # Jest config, security tests, integration setup
    frontend/       # Vitest config, MSW mocks, accessibility tests
    e2e/            # Playwright config, page objects, fixtures
    mobile/         # Maestro E2E, React Native test utils
    contract/       # Consumer-driven contract tests (Pact)
```

---

## Architecture Decisions

Key design choices are documented in `docs/adr/`. Database schemas in `docs/database/`. Operational runbooks in `docs/runbook/`.

---

## License

MIT
