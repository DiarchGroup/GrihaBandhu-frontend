# Recorded project tools and recovery

Last verified: 2026-10-29

## Scope and users

The construction project portal reuses the standalone backend for every durable
read and write. Organization admins configure their own registered state at
`/orgadmin-settings`. Platform admins manage shared GST rates at
`/platformadmin-materials`; organization admins have a read-only GST catalog.

## Acceptance

- `GET/PATCH /api/v1/organizations/me` loads and saves the caller's actual
  registered state. Whitespace is trimmed; 1–100 characters are accepted. Failed
  saves retain input and offer refresh/reconciliation. There is no organization
  selector in the mutation payload. Organization names remain identity-provider
  managed; notification settings remain unavailable.
- Shared GST rate creation accepts only an HSN/SAC code and an integer percentage
  between 0 and 100. The form supports reset, validation, pending, error/retry,
  persisted reload, current rate and historical entries. Changes take effect
  immediately; scheduling dates are not supported. An organization admin never
  sees the create control; the backend independently enforces platform authority.
- A repeated submission of the current rate is a backend no-op. Per-code writes
  serialize, and closing history, inserting a rate and auditing commit together.
- BOQ management's Material summary groups quantities by material identity and
  unit; unlike units are never added together. Rate analysis exposes each saved
  line's rate build-up; Wastage & margin shows adjustments; Tax details shows the
  server's aggregate CGST/SGST/IGST and total. Per-line tax allocations are not
  invented. All tabs share loading, empty, failure and retry states, and old
  totals are suppressed during refresh/failure.
- Staff's project AI Planner tab resolves this project's access and mounts the
  existing planner only with `drawing:view`. A project switch remounts its
  workspace; no data or work from the previous project carries over. Restore
  errors are explicit and retryable. A delayed restore never overwrites new
  interview input; Clear cancels/invalidates local work, and late responses cannot
  restore it. Repeated Generate clicks share one pending run. Generation displays elapsed wait only, without claiming unreported stages. After timeout or
  interruption, Check for saved plan reads persisted state without starting a new
  provider call. A check also works when the returned detail is unchanged.
- `/analytics` displays recorded schedule/progress, payment milestones and BOQ
  totals from their existing endpoints. Each section requires its own backend
  permission, validates its response and hides on 403. Failed reads show an error
  and refresh action, rather than zero balances. Payment totals are manually
  recorded; BOQs are estimates. Market prices, profitability, price locks and
  bank balances are not inferred.
- Permission predicates and page gates require explicit backend grants. Empty
  roles/permissions and browser storage grant nothing.
- Demo-to-regular conversion reports success only for the intended project's
  confirmed `project_type: REGULAR` response. Errors stay visible. No browser
  marker is set before confirmation, and a backend DEMO value overrides stale
  local conversion markers. Refresh reconciles interrupted conversion.

## Verification

`e2e/feature-completion.spec.ts` exercises desktop/mobile forms, errors, empty
states, retries, persisted reload, permission absence, analysis tabs, failed and
successful conversion, and saved planner recovery against a loopback fixture.
`features/ai-planner/hooks/use-planner.test.tsx` tests interrupted work, duplicate
starts, late restoration and Clear. Backend
`test/feature-completion.e2e-spec.ts` checks real HTTP validation/guards and an
explicitly isolated PostgreSQL database, including concurrent rates and audit
rollback. Live WorkOS, OpenAI and CRM provider calls are outside this acceptance.

## Residual capabilities

The broader gap map and dependencies remain in
[the feature audit](../exec-plans/active/2026-10-29-feature-completion.md).
Generic documents, notifications/delivery, contractor dispatch, video monitoring,
checkout and a broader sales lifecycle are not implemented by these changes.
