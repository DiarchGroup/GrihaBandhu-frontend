# Plan: Design revision requests and review

Status: active
**Owner:** Codex
**Started:** 2026-10-21
**Last updated:** 2026-10-21

## Outcome
Homeowners submit included revision requests; assigned architects review them and share feedback visible to homeowners.

## Acceptance Criteria
- Dedicated request permission does not grant drawing upload or review access.
- Project access is enforced on reads and writes, with audited changes.
- Three included requests per project, enforced under concurrency; paid requests unavailable.
- Request history, review status and feedback survive reloads.
- Backend migration and deployment precede frontend promotion.

## Plan
- Add request permission migration, review fields, scoped APIs and atomic quota/audit writes.
- Add homeowner history and architect review UI, validated BFF routes and tests.
- Run full verification, ship backend then frontend through existing release gates.

## Progress log

- 2026-10-21: Request/review flow implemented; validation in progress.

## Decision log
- Use dedicated request and architect review permissions. Live verification found legacy homeowner upload grants; upload permission must never imply review authority.
- Completed and rejected requests still count toward the three included requests; no paid flow or response-time guarantee.
- In-app project review queue; no email/SMS notification service added.

## Verification
`npm test`: 39 suites, 352 tests passed. `npm run typecheck` and harness passed. Desktop/mobile Playwright homeowner → architect → homeowner journey passed. `npm run build -- --webpack` passed; local default Turbopack hit a worker-port sandbox error, so release CI must pass the default compiler before promotion.

## Handoff
Implementation in progress. Original deployment checkouts remain untouched.
