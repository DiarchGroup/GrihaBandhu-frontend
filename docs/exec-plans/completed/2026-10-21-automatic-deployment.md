# Restore automatic production deployment

Status: completed
Owner: Codex
Created: 2026-10-21
Last updated: 2026-10-21

## Outcome

Main pushes validate, stage production, check health, then promote the tested build.

## Context

User authorized restoring auto deploy with migration, backup and health gates.
Backend owns data migration and backup; see [release runbook](../../deployment.md).

## Scope

- In: main/manual production triggers, reusable CI, staged/public checks, tests.
- Out: uncommitted dashboard changes, GHCR publication and CRM activation.

## Plan

- [x] Add staged production deployment and CI gates.
- [x] Test failed builds, backend/homepage health and promotion failures.
- [x] Validate repository and prepare reviewable pipeline change.

## Acceptance criteria

Failed staged checks never promote; main releases wait for validation and do not
cancel active promotions. Failed live checks report a failed release.

## Verification

`npm run verify` passed (339 tests / 36 files, build, typecheck, harness). Deployment/preflight safety tests: 15 passed. Shell syntax, workflow YAML and diff checks passed.

## Risks and rollback

See the runbook for independent repository ordering and deliberate Vercel rollback.

## Progress log

- 2026-10-21: Implemented staged release and negative-path tests; validation running.

## Decision log

- 2026-10-21: Reuse CI and production Vercel configuration; no local secret pulls.

Publication does not deploy until the main-branch change is merged.
