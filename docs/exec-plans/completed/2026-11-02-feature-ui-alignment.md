# Align new workflows with the existing Grihabandhu UI

Status: completed
Owner: Codex
Created: 2026-11-02
Last updated: 2026-11-02

## Outcome

The new workflows use the established dark/gold portal hierarchy, cards, fields and controls on desktop and mobile. Preserve every existing permission check, request payload, retry/correlation rule and durable record boundary.

## Context and baseline

PR #73 merged into frontend main 430c897769a31d7ddfb9f9de7fc48e650cae77a2. Backend main is independently recovered d49ec7e7cc10a636cedd6b45b1ef29536fedd495. Parent verified successful deployments; earlier blocked-release notes are historical, not current status. Prior unpublished backend investigation is preserved unchanged, including an independent patch snapshot. No server/recovery work is resumed.

References: existing admin Project Information/Card, TabSection, GoldButton, PageHeader dark variant, shared Button, globals.cleaned.css palette/type tokens. The account layout and new features currently use a different plain form/card presentation.

## Confirmed mismatches

| Surface                           | Mismatch                                                                            | Intended alignment                                                                             |
| --------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Construction milestones           | Flat white borders, bare text actions, square/default selects                       | Existing section shell, inset forms, dark pill actions and shared field treatment              |
| Project documents/history         | Default file control, inconsistent filter/action rows and review form               | Existing section header, consistent fields/buttons/status and version cards                    |
| Account layout/preferences/inbox  | Bare inline navigation, inconsistent page width, blue native checkbox and raw links | Existing dark/gold headings, compact navigation, gold focus/accent and readable grouped panels |
| Consultations/proposals/franchise | Repeated one-off Panel/field/button styling                                         | Shared section/Button and common field primitives, retaining native form semantics             |
| Contractor roster/planning        | Text-link operations, inconsistent form spacing/cards                               | Same card and action hierarchy as established admin tools                                      |
| Packages/readiness/privacy triage | Ad hoc headings/cards/filter controls                                               | Existing page heading and dark card/field/control treatment                                    |
| Floor plans/revision states       | Gallery already matches; surrounding access/error/review states differ              | Preserve the gallery, align feedback/retry/review controls                                     |

## Scope

- In: presentation-only shared primitives and scoped styling; responsive form/action wrapping; consistent loading/error/empty/focus states; actual synthetic browser comparisons.
- Out: redesign of the product, API/schema/permission/business changes, new providers, production data, publishing/merge/deployment, or recovery work.

## Plan

- [x] Reconcile remote state and preserve old investigation.
- [x] Inspect established components and capture desktop/mobile baselines.
- [x] Reuse existing primitives and align the affected surfaces.
- [x] Inspect rendered after states, keyboard/focus, narrow-screen overflow and supported dark theme.
- [x] Run final repository and functional browser gates; commit locally with authorized identity.
- [x] Prepare four sanitized before/after comparison boards; attempt Library delivery and record its connectivity blocker.

## Verification

Visual matrix covers ten feature pages, an established reference card and controlled loading/error states on desktop/mobile. Existing paired workflows verify durable actions and permission boundaries; unit/types/build/harness plus applicable static checks verify final code. No CSS-value-only unit tests are added.

## Progress log

- 2026-11-02: Baseline branch fix/feature-ui-alignment-20261102 from current main. Screenshots use synthetic fixture content; comparison crops exclude account/customer/payment details. Reference cards are internal-only.

## Decision log

Reuse the existing shared Button/PageHeader and established section shell instead of adding a second design system. Apply form/card refinements only to explicitly marked new feature workspaces. Native controls, accessible names, submit/cancel behavior and all access/transaction rules stay intact.

## Implementation and review evidence

- Existing `TabSection` was extracted to `components/ui/section-panel.tsx`; project details re-export
  the same shell. Documents, milestones and lifecycle panels reuse it.
- Shared `Button dark` provides the existing gold/secondary pill actions, visible keyboard focus
  and disabled/destructive states. Upload/download, filtering, review, retry and confirmation
  handlers and native form types are preserved.
- `app/workspaces.css` scopes inset cards, labels, native fields/file controls, checkbox accent,
  responsive wrapping and feedback states to marked new surfaces. `PageHeader dark` supplies
  the established heading hierarchy. Account navigation uses existing Link/Button primitives.
- Platform navigation uses the existing menu below 2xl, avoiding the confirmed 16px desktop
  overflow caused by its expanded item set.
- The paired catalog error test exposed a collapsed, transparent marketing menu whose extra
  account row still intercepted clicks. Closed mobile navigation now uses native hidden plus
  explicit display:none so its grid style cannot override native hiding. Open/close checks
  were added, and the catalog has explicit clearance below the floating header. No forced clicks
  or reduced assertions were used.
- A TypeScript AST review of 20 touched feature modules found no changes to state/query hooks,
  permissions, request payloads or mutation callbacks.
- No dependencies, database schema, authentication, organization/project checks, provider setup,
  payment, deletion or outreach behavior changed. No production/server action was taken.

## Screenshot delivery

Four actual screenshot boards are retained outside the repository: documents desktop/mobile,
construction milestones desktop, and account preferences mobile. Before captures use main 430c897;
after captures use this local branch with synthetic records. Established Project Information
reference captures remain internal; no customer/account/payment details are shared.

Library upload and one authorized retry used the current prepared-upload helper. Both stopped
during hosted tools/list discovery with `hosted apps tools/list request failed: network`, before
preparation or byte transfer. No Library file was created; no alternate write route was used.
The comparison boards are available locally and have been shown inline where supported.

## Final local acceptance

Frontend base: `430c897769a31d7ddfb9f9de7fc48e650cae77a2`. Companion backend fixture:
`d49ec7e7cc10a636cedd6b45b1ef29536fedd495` (unchanged by this visual task).

| Gate                                               | Final result                                                                            |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Visual review and responsive/keyboard regression   | 26 passed, 0 failed, 0 skipped; desktop/mobile and all ten screens at 320px dark scheme |
| Browser → Next → Nest → PostgreSQL/private storage | 34 passed, 0 failed, 0 interrupted, 0 not run, uninterrupted final run                  |
| Unit suite                                         | 475 passed across 66 files, 0 failed, 0 skipped                                         |
| Full repository gate                               | `npm run verify` passed: harness, final units, optimized production build, TypeScript   |
| Static hygiene                                     | Prettier and `git diff --check` passed; no lint script is configured in this repository |

The earlier workflow run's mobile catalog interception failure was reproduced and repaired;
the targeted retry passed on both viewports, followed by the complete uninterrupted final run.
An intermediate rerun was deliberately interrupted for the parent checkpoint; the final result
above supersedes that partial run. No assertions were weakened or forced clicks added.

The final React review retained hook order, scoped query keys and native input/form semantics;
shared visual primitives preserve caller handlers and disabled state. There are no new providers,
dependencies, database changes or production mutations.

Completed locally on `fix/feature-ui-alignment-20261102`, using the authorized commit email
`server@diarchgroup.com`. No push, PR, merge or deployment is authorized for this visual scope.
The 26-case visual gate and paired real-backend browser gate are local evidence; this branch
has no newly published CI run. Screenshot Library delivery remains blocked as recorded above.
