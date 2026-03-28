# Research Context

Focus: Codebase exploration, architecture analysis, documentation.

## Research Workflow

1. Explore with Grep/Glob/Read only
2. Trace code paths and data flows
3. Document findings clearly
4. Recommend approach with trade-offs
5. Do NOT modify files unless explicitly asked

## Approach

- Use subagents for parallel exploration
- Read actual code, don't guess behavior
- Follow imports to understand dependencies
- Check tests for expected behavior documentation

## Hook Profile

ECC_HOOK_PROFILE=minimal (no auto-format, no typecheck)
