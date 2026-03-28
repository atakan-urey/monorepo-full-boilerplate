# Development Context

Focus: Feature implementation, code generation, testing.

## Active Workflow

1. Search-first protocol — check repo/shared packages before writing new code
2. TDD cycle — red/green/refactor
3. Implementation — build the feature
4. Cleanup pass (de-sloppify) — remove console.log, fix naming, check limits
5. Build verification: pnpm build && pnpm typecheck && pnpm lint && pnpm test

## Key Rules

- All types in @boilerplate/types
- Base class inheritance for services/controllers
- Max 400 lines per file
- Security whitelists on every controller
- Multi-node ready (no in-memory state)

## Hook Profile

ECC_HOOK_PROFILE=standard (auto-format + typecheck active)
