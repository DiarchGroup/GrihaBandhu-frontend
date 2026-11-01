# Quality Score

Last verified: 2026-10-31

Scores describe repository evidence, not production guarantees. See the
[completed workflow plan](exec-plans/completed/2026-10-31-remaining-workflows.md) for final
counts, exact contracts and external activation limits.

| Area             | Grade | Current evidence                                                                               | Remaining improvement                                                                      |
| ---------------- | ----- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Build and types  | A     | Strict TypeScript, production build, repository harness and CI type check                      | Repository lint/format enforcement                                                         |
| Unit coverage    | B     | Reader/BFF/mutation/permission/privacy/planner recovery and real hydration regressions         | Broaden legacy screens as contracts change                                                 |
| Browser coverage | B     | Desktop/mobile deterministic CI plus paired Next→Nest→PostgreSQL/private-disk acceptance       | Approved companion refs for paired CI; real identity/provider checks in a safe environment |
| Architecture     | B     | Backend-only persistence, shared boundaries, subject/organization-isolated private caches      | Continue removing legacy cookie-based admin fallbacks                                      |
| Security         | B     | WorkOS layouts, backend permission checks, negative scope and private-history acceptance       | External identity/production configuration verification                                    |
| Reliability      | B     | Recoverable failed/empty/repeated/interrupted workflows; backend correlation/readiness signals | Configure external alerting and verify actual providers                                    |
| Documentation    | B     | Indexed contracts, fixture commands, completed gap and activation matrix                       | Keep domain evidence current                                                               |

Known gaps belong in `exec-plans/tech-debt-tracker.md`, not only in this scorecard.
