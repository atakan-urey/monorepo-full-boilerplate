# Lessons Learned

Records patterns and mistakes learned from user corrections. Update after every correction to prevent recurrence.

---

## Format

Each record must follow this structure:

**Date:** YYYY-MM-DD
**Category:** TypeScript | Frontend | Backend | Testing | DevOps | Architecture | Security
**Confidence:** 0.3 | 0.5 | 0.7 | 0.9
**Scope:** boilerplate | project:<name> | universal
**Mistake:** What was done wrong
**Root Cause:** Why it happened
**Correct Approach:** How it should be done
**Rule:** Short rule to prevent recurrence

### Confidence Levels

- 0.3 — First occurrence, might be situational
- 0.5 — Seen 2-3 times, likely a pattern
- 0.7 — Confirmed pattern, reliable rule
- 0.9 — Proven across multiple projects, universal truth

### Scope

- `boilerplate` — Applies to this monorepo boilerplate infrastructure
- `project:<name>` — Specific to a derived project
- `universal` — Applies to all TypeScript/Node.js projects

---

## Records

### 2026-02-06 — TypeScript: Wrong truncateText test expectation

**Confidence:** 0.7
**Scope:** boilerplate
**Mistake:** Function behavior was guessed when writing test
**Root Cause:** Test expectation written without reading the actual implementation
**Correct Approach:** Read the function's actual behavior first, then write the test
**Rule:** Always inspect function implementation before writing tests

---

### 2026-02-06 — TypeScript: Undefined assignment to optional property in strict mode

**Confidence:** 0.7
**Scope:** boilerplate
**Mistake:** Directly assigned undefined to optional property
**Root Cause:** exactOptionalPropertyTypes: true forbids undefined assignment
**Correct Approach:** Use conditional spreading — ...(val !== undefined && { prop: val })
**Rule:** Always use conditional spread for optional property assignment

---

### 2026-02-06 — TypeScript: Dot notation on index signature

**Confidence:** 0.7
**Scope:** boilerplate
**Mistake:** Used dot notation on objects with index signatures
**Root Cause:** Strict mode doesn't allow dot notation for index signatures
**Correct Approach:** Use bracket notation — obj['prop']
**Rule:** Always use bracket notation for headers, query, env and similar index signature objects

---

### 2026-02-06 — TypeScript: Optional peer dependency import error

**Confidence:** 0.7
**Scope:** boilerplate
**Mistake:** Imported optional peer dependency with normal import
**Root Cause:** Package may not be installed, static import fails
**Correct Approach:** Use dynamic import + @ts-expect-error
**Rule:** Always load optional peer dependencies via dynamic import

---

### 2026-02-13 — Frontend: MUI shorthand color props fail with separate emotion cache

**Confidence:** 0.7
**Scope:** boilerplate
**Mistake:** Used shorthand color props in MUI components
**Root Cause:** Shorthand props can't resolve with a separate emotion cache
**Correct Approach:** Use CSS variables — var(--mui-palette-text-secondary)
**Rule:** Always use CSS variable format for MUI colors

---

### 2026-02-13 — Frontend: DebouncedInput onChange ref change causes infinite loop

**Confidence:** 0.7
**Scope:** boilerplate
**Mistake:** Used onChange callback as a dependency in DebouncedInput
**Root Cause:** New callback reference on every render triggers infinite loop
**Correct Approach:** Use useRef for stable callback + lastEmittedRef to prevent duplicates
**Rule:** Stabilize callbacks with useRef in debounced inputs
