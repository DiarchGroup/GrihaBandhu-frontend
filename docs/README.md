# Repository Knowledge Base

Last verified: 2026-07-24

This directory is the versioned system of record for product and engineering knowledge.

## Read by task

| Task | Read |
| --- | --- |
| Change a page, component, or interaction | `FRONTEND.md`, relevant product spec |
| Change auth, API, data, or tenancy | `SECURITY.md`, `RELIABILITY.md`, `../ARCHITECTURE.md` |
| Plan a cross-cutting change | `exec-plans/README.md`, `exec-plans/TEMPLATE.md` |
| Assess gaps or cleanup | `QUALITY_SCORE.md`, `exec-plans/tech-debt-tracker.md` |
| Make a lasting design decision | `design-docs/index.md`, `design-docs/core-beliefs.md` |

## Catalog

- `design-docs/`: durable design decisions and engineering principles.
- `product-specs/`: current user-facing surface and behavior catalog.
- `exec-plans/`: active/completed implementation plans and tracked debt.
- `FRONTEND.md`: rendering, state, accessibility, and browser verification.
- `RELIABILITY.md`: runtime failure behavior and operational checks.
- `SECURITY.md`: authentication, authorization, boundary, and secret-handling rules.
- `QUALITY_SCORE.md`: evidence-based snapshot of current engineering coverage.

Documents marked `Last verified` must be refreshed when their owning behavior changes. Run
`npm run harness:check` to validate required structure, links, and freshness.

Production release and recovery: [Deployment runbook](deployment.md).
