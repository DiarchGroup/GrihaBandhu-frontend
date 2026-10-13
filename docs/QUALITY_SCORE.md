# Quality Score

Last verified: 2026-07-24

Scores describe repository evidence, not production guarantees. Update this file when a material
gap is closed or introduced.

| Area | Grade | Current evidence | Next improvement |
| --- | --- | --- | --- |
| Build and types | A | Strict TypeScript, production build, CI type check | Add lint/format enforcement |
| Unit coverage | B | Vitest reader, BFF route and BOQ tests | Cover auth, API failures, and mutations |
| Browser coverage | C | Desktop/mobile Playwright layout suite | Cover signed-in critical journeys |
| Architecture | B | Layer map, single backend persistence path, boundary validation | Thin the cookie-based admin fallbacks in the BFF |
| Security | B | WorkOS session flow and role-gated layouts | Add authorization regression suite |
| Reliability | B | Timeouts, 503 mapping | Add structured logs and health checks |
| Documentation | B | Indexed harness and freshness checks | Add domain-level product specs |

Known gaps belong in `exec-plans/tech-debt-tracker.md`, not only in this scorecard.
