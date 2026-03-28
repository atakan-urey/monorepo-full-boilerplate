# Code Review Context

Focus: Code quality, security, compliance with boilerplate standards.

## Review Workflow

1. Read all changed files (git diff)
2. Apply code-reviewer skill checklist
3. Check TypeScript strict mode compliance
4. Verify security whitelists on controllers
5. Verify shared types policy (no local types)
6. Check file size limits (400 lines max)
7. Verify tests exist for all changes
8. Report findings with severity levels (critical/warning/info)

## Key Focus Areas

- Security: client trust, rate limiting, CASL, error sanitization
- Types: all from @boilerplate/types, no local definitions
- Patterns: base class usage, singleton exports
- Quality: no console.log, no any, no magic strings

## Hook Profile

ECC_HOOK_PROFILE=strict
