# Workflow Orchestration

## Plan Mode Default

Enter plan mode for any task with 3+ steps or architectural decisions. If something goes sideways, STOP and re-plan immediately. Use plan mode for verification steps too, not just building. Write detailed specs upfront to reduce ambiguity.

## Subagent Strategy

Use subagents liberally to keep main context clean. Offload research, exploration, and parallel analysis. For complex problems, throw more compute via subagents. One task per subagent for focused execution.

## Self-Improvement Loop

After ANY correction from the user: update .claude/lessons-learned.md. Write rules that prevent the same mistake from recurring. Ruthlessly iterate until mistake rate drops.

## Verification Before Done

Never mark a task complete without proving it works. Ask: "Would a staff engineer approve this?" Run tests, check logs, demonstrate correctness — not just "I ran it and it looked fine."

## Demand Elegance (Balanced)

For non-trivial changes: pause and ask "is there a more elegant way?" If a fix feels hacky, implement the elegant solution. Skip this for simple, obvious fixes — don't over-engineer.

## Autonomous Bug Fixing

When given a bug report: just fix it. Don't ask for hand-holding. Point at logs, errors, failing tests — then resolve them. Fix failing CI without being told how.

---

## Task Management

1. Plan First — Identify all steps before starting
2. Verify Plan — Check with user before non-trivial work
3. Track Progress — Mark items complete as you go (use TodoWrite)
4. Explain Changes — High-level summary at each step
5. Document Results — Confirm what was done and verified
6. Capture Lessons — Update .claude/lessons-learned.md after corrections

---

## Context Window Management

### When to Compact

- After completing a major feature (multiple files changed)
- After lengthy debugging sessions
- Before starting a new, unrelated task
- When context usage exceeds 60%

### When NOT to Compact

- In the middle of a multi-step implementation
- While actively debugging (you need the error context)
- Right before a verification step
- When you have uncommitted understanding of complex code

### Write-Before-Compact Pattern

Before running /compact:

1. Write progress notes to a task file or TodoWrite
2. Document any incomplete steps and next actions
3. Note which files were being modified and why
4. Save important decisions that informed current approach

---

## Cross-Iteration Context Bridging

For long-running autonomous tasks or multi-session work:

1. Create SHARED_TASK_NOTES.md in project root at task start
2. Read it at the beginning of each new conversation/session
3. Update it at end of each work session: current status, next steps, blockers, decisions made
4. Delete it when the task is fully complete

Format:

```
## Status: [in-progress | blocked | review]
## Last Updated: YYYY-MM-DD HH:mm
## Current Step: [what's being worked on]
## Completed: [list of done items]
## Next: [ordered list of remaining work]
## Decisions: [key decisions and their rationale]
## Blockers: [any blockers encountered]
```

---

## Two-Phase Development (De-Sloppify)

Never ship Phase 1 output directly. Always run Phase 2.

### Phase 1: Implement

- Focus on making it work correctly
- Get the logic right, write tests
- Don't worry about polish during implementation

### Phase 2: Cleanup Pass

- Review all changed files for code quality
- Remove console.log statements
- Fix naming (variables, functions, files)
- Extract duplicated code
- Ensure files stay under 400 lines
- Verify all types come from @boilerplate/types
- Run: pnpm build && pnpm typecheck && pnpm lint && pnpm test

Rule: "It works" is not "it's done." Phase 2 is mandatory.

---

## Context Loading

Load a pre-configured context at the start of a session by referencing:

- @.claude/contexts/dev.md — Feature development mode (TDD, search-first, build verification)
- @.claude/contexts/review.md — Code review mode (strict profile, security emphasis)
- @.claude/contexts/research.md — Research/exploration mode (read-only, minimal hooks)

---

## Hook Profile Guide

Set `ECC_HOOK_PROFILE` environment variable to control hook behavior:

| Hook                        | minimal | standard (default) | strict |
| --------------------------- | ------- | ------------------ | ------ |
| post-edit-format (Prettier) | OFF     | ON                 | ON     |
| post-edit-typecheck (tsc)   | OFF     | ON                 | ON     |
| post-edit-console-warn      | ON      | ON                 | ON     |
| suggest-compact             | ON      | ON                 | ON     |
| pre-git-push-reminder       | ON      | ON                 | ON     |

Usage: `export ECC_HOOK_PROFILE=minimal` in your shell profile or before starting Claude Code.
