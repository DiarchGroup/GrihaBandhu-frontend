# Technical Debt Tracker

Last verified: 2026-10-31

| Priority       | Area                   | Evidence                                                                                                                                                                                          | Desired invariant                                                           |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Resolved       | Persistence            | Frontend database dependencies and legacy persistence are absent; `ARCHITECTURE.md` documents backend-only persistence                                                                            | Preserve one backend persistence path                                       |
| Resolved scope | Authorization tests    | Current workflow acceptance exercises caller/tenant/role denials, subject-isolated caches and private proposal/contractor history                                                                 | Preserve negative coverage; external identity integration remains separate  |
| P2             | Browser tests          | Deterministic desktop/mobile CI and paired real Nest/PostgreSQL/private-storage acceptance cover current workflows; new remote jobs await publication and paired CI needs approved companion refs | Add authenticated provider integration in a dedicated safe test environment |
| P2             | External observability | Backend privacy-safe request/storage/planner signals and scoped readiness are implemented                                                                                                         | Provision approved metrics/traces/alert destinations and SLOs               |
| P2             | Code quality           | No repository lint/format gate is configured                                                                                                                                                      | Mechanical style and boundary enforcement                                   |

When taking an item, create an execution plan and link it from the Evidence column. Remove the row
only after the invariant is implemented and verified.
