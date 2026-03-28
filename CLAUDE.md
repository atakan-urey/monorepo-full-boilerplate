# Project Instructions

## Core Principles

- Simplicity First — Make every change as simple as possible. Minimal code impact.
- No Laziness — Find root causes. No temporary fixes. Senior developer standards.
- Minimal Impact — Only touch what's necessary. Never introduce new bugs.
- Multi-Node Ready — Always design for multiple backend instances. Never assume a single process.

---

## Lessons Learned

Detailed records: @.claude/lessons-learned.md

Update immediately on user correction. Boilerplate issues go to @.claude/boilerplate-recommendations.md.

---

## Architecture

Monorepo Boilerplate — Full-stack TypeScript (NestJS/TypeORM/Mongoose + React/Next.js + React Native/Expo + Docker/K8s). Build orchestration via Turborepo.

CRITICAL — Template Rule: Packages ending with -template are original boilerplate templates. Clone them for new projects, NEVER develop on the original. Templates are only edited for boilerplate infrastructure improvements.

CRITICAL — Shared vs Local: Templates host their own UI components locally. When multiple copies are made from the same template, shared components can be moved to packages/shared/frontend. This is done per-project, not in the boilerplate.

Packages:

- packages/backend/api-template — NestJS REST API (TypeORM, Swagger, Terminus health checks)
- packages/frontend/nextjs-template — Next.js 15+ App Router (Tailwind + shadcn/ui)
- packages/frontend/dashboard-template — MUI Dashboard (Next.js 16 + MUI 7)
- packages/frontend/react-vite-template — React Vite CSR (React Router + Tailwind)
- packages/mobile/expo-template — React Native Expo (NativeWind)
- packages/shared/backend — Base classes, configs, messaging, AI, NestJS utilities (./nestjs subpath)
- packages/shared/frontend — MUI component library, theme, hooks, utils
- packages/shared/types — Shared TypeScript types
- packages/shared/utils — Date utilities (date-fns)
- packages/shared/email — Email service (Resend + React Email)
- packages/shared/validation — Shared validation schemas (Zod)
- devops/ — CI/CD, Docker, K8s
- config/observability/ — Prometheus, Grafana, Loki
- tests/templates/ — Jest, Vitest, Playwright, Maestro

---

## Agent Models

All agents run on Opus for maximum quality and rule compliance.

- backend-architect (opus) — Architecture decisions, API design
- api-security-audit (opus) — Security analysis, vulnerability detection
- refactoring-specialist (opus) — Code structure, SOLID, patterns
- figma-design-manager (opus) — Figma MCP design system management
- e2e-test-engineer (opus) — E2E tests (curl, Chrome MCP, Maestro)
- test-engineer (opus) — Unit/integration tests
- code-reviewer (opus) — Checklist-based code review
- frontend-developer (opus) — React/MUI development
- mobile-developer (opus) — React Native/Expo development
- typescript-pro (opus) — TypeScript type system
- fullstack-developer (opus) — Full-stack development
- devops-engineer (opus) — CI/CD, Docker, deploy
- db-migration-specialist (opus) — DB migration, schema evolution

---

## Model Routing Guide

| Task Type                 | Model  | Rationale                          |
| ------------------------- | ------ | ---------------------------------- |
| Architecture decisions    | Opus   | Deep reasoning, trade-off analysis |
| Security audit            | Opus   | Nuanced vulnerability detection    |
| Complex refactoring       | Opus   | Multi-file impact analysis         |
| Feature implementation    | Opus   | High-quality, rule-compliant code  |
| Test writing              | Opus   | Comprehensive coverage, patterns   |
| Frontend development      | Opus   | Component generation, styling      |
| Code review               | Opus   | Nuanced quality assessment         |
| DevOps / CI/CD            | Opus   | Infrastructure reliability         |
| DB migrations             | Opus   | Safe schema evolution              |
| Mobile development        | Opus   | Cross-platform consistency         |
| TypeScript types          | Opus   | Advanced type system               |
| Figma design management   | Opus   | Design system consistency          |
| E2E testing               | Opus   | Thorough flow verification         |
| Code search/exploration   | Sonnet | Fast discovery with good quality   |
| Simple renames/formatting | Sonnet | Mechanical changes                 |
| Documentation             | Sonnet | Structured writing                 |

Rule: All subagents use Opus for quality and rule compliance. Sonnet only for lightweight exploration/search.

---

## Commands

- pnpm dev — Start all services
- pnpm dev:api — Backend only
- pnpm dev:web — Frontend only
- pnpm build — Build all packages
- pnpm typecheck — Type check
- pnpm test — All tests
- pnpm lint — ESLint
- pnpm format — Prettier

---

## Before Commit (REQUIRED)

1. pnpm build → 2. pnpm typecheck → 3. pnpm lint → 4. pnpm test → 5. E2E (if needed) → 6. Conventional commit
