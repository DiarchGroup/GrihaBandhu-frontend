# Technical Debt Tracker

Last verified: 2026-07-24

| Priority | Area | Evidence | Desired invariant |
| --- | --- | --- | --- |
| P1 | Persistence | PostgreSQL/Prisma and legacy SQLite implementations coexist | One canonical persistence path |
| P1 | Authorization tests | Protected layouts exist; negative API coverage is limited | Auth and cross-scope denials are tested |
| P2 | Browser tests | Layout coverage exists but critical workflows are sparse | Core portal/admin journeys run in CI |
| P2 | Observability | Errors are mostly console or response based | Structured, correlated server diagnostics |
| P2 | Code quality | No repository lint/format gate is configured | Mechanical style and boundary enforcement |

When taking an item, create an execution plan and link it from the Evidence column. Remove the row
only after the invariant is implemented and verified.
