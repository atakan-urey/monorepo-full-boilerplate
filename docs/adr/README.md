# Architecture Decision Records (ADR)

This directory contains Architecture Decision Records for the project.

## What is an ADR?

An Architecture Decision Record (ADR) is a document that captures an important architectural decision made along with its context and consequences.

## ADR Lifecycle

```
Proposed → Accepted → [Deprecated | Superseded]
```

| Status         | Meaning                                 |
| -------------- | --------------------------------------- |
| **Proposed**   | Under discussion, not yet accepted      |
| **Accepted**   | Decision has been made and is in effect |
| **Deprecated** | No longer applies to new code           |
| **Superseded** | Replaced by a newer ADR                 |

## When to Write an ADR

Write an ADR when:

- Making a significant architectural decision
- Choosing between multiple valid approaches
- Introducing new patterns or technologies
- Changing existing patterns or removing technologies
- The decision will have lasting impact

## Numbering Scheme

ADRs are numbered sequentially: `0001`, `0002`, `0003`, etc.

Never reuse numbers, even for superseded ADRs.

## Template

Use [template.md](./template.md) for new ADRs.

Quick start:

```bash
# Create new ADR
cp docs/adr/template.md docs/adr/NNNN-title-with-dashes.md
# Edit the file
```

## Index

| #                                        | Title                                           | Status   | Date       |
| ---------------------------------------- | ----------------------------------------------- | -------- | ---------- |
| [0001](./0001-monorepo-structure.md)     | Monorepo Structure with pnpm Workspaces         | Accepted | 2024-01-01 |
| [0002](./0002-base-class-pattern.md)     | Base Class Pattern for Services and Controllers | Accepted | 2024-01-02 |
| [0003](./0003-message-broker-factory.md) | Message Broker Factory Pattern                  | Accepted | 2024-01-03 |

## References

- [ADR GitHub Organization](https://adr.github.io/)
- [MADR Template](https://adr.github.io/madr/)
- [Documenting Architecture Decisions - Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
