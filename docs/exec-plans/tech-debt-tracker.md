# Technical Debt Tracker

Last verified: 2026-10-29

| Priority | Area | Evidence | Desired invariant |
| --- | --- | --- | --- |
| Resolved | Persistence | Frontend database dependencies and legacy persistence are absent; `ARCHITECTURE.md` documents backend-only persistence | Preserve one backend persistence path |
| P1 | Authorization tests | Protected layouts exist; negative API coverage is limited | Auth and cross-scope denials are tested |
| P2 | Browser tests | Isolated desktop/mobile feature acceptance now covers settings, GST, BOQ, planner recovery, conversion and analytics; real identity/provider acceptance remains limited | Add authenticated provider integration in a dedicated safe test environment |
| P2 | Observability | Errors are mostly console or response based | Structured, correlated server diagnostics |
| P2 | Code quality | No repository lint/format gate is configured | Mechanical style and boundary enforcement |

When taking an item, create an execution plan and link it from the Evidence column. Remove the row
only after the invariant is implemented and verified.
