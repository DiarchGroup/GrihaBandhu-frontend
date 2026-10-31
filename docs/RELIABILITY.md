# Reliability

Last verified: 2026-07-24

## Runtime expectations

- Backend calls use bounded timeouts and surface actionable errors.
- Database unavailability maps to HTTP 503, not a validation response.
- Protected pages fail closed when a session or role cannot be established.
- Mutations validate input before persistence and return stable error shapes.
- UI data surfaces provide explicit loading, empty, and failure behavior.

## Local feedback loop

1. `npm ci`
2. Copy `.env.example` to `.env.local` and supply secrets locally.
3. Start the backend (`grihabandhu-backend`, `pnpm start:dev`); it owns the database.
4. `npm run dev`
5. `npm run verify` before handoff

Use a distinct `PORT` for concurrent worktrees. All worktrees share whatever backend
`NEXT_PUBLIC_API_BASE_URL` points at.

## Production feedback loop

Main pushes and manual main-branch runs deploy to Vercel after reusable CI succeeds.
See the [deployment runbook](deployment.md) for staged production builds, bounded
backend/homepage health checks before promotion, post-promotion checks and recovery.
Git-based Vercel auto deployment stays disabled; Actions is the release path.
GHCR image publication remains manual and is independent of the live site.

Backend releases own database backup verification and migrations. Coordinate
schema-dependent frontend releases after backend deployment. Existing read-only
preflight remains an optional diagnostic and never starts deployment.

## Internal workflows and acceptance (2026-10-31)

See [remaining workflow contracts](product-specs/remaining-workflows.md) and [provider-free acceptance commands](testing/workflow-acceptance.md). New internal records never imply external delivery, payment, credential verification, legal signature or erasure. Final-head database and paired browser acceptance are required in addition to unit/build CI.
