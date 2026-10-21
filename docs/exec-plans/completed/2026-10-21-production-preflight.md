# Read-only deployment prerequisite evidence

Status: completed (implementation; production execution pending)
Owner: Deployment engineering
Last verified: 2026-10-21

## Outcome

Implement a separately reviewed manual-only metadata collector so an authorized Actions operator can verify deployment prerequisites through existing secret injection. See [operator and security contract](../../production-preflight.md).

## Acceptance criteria

- [x] Main/manual/repository guards and read-only GitHub permissions.
- [x] Fixed target/resource allowlists; no dependency installs or production mutations.
- [x] Sanitized metadata only; secret/customer canaries cannot appear in logs.
- [x] Unverified backup/rollback/target evidence cannot become deployment readiness.
- [x] Final focused and repository verification; draft PR prepared for review.

## Constraints and decisions

User authorized deployment engineering; parent authorized preparation/publication of draft preflight PRs, not merging or production rollout. Reuse existing secrets only. No credentials/grants created, no deployment dispatch, migrations, seeds or provider sends. Native CLI authentication cannot dispatch; after review/merge the user or another authorized operator must manually dispatch the preflight. No input can select arbitrary targets or shell commands.

## Verification

Run `node --test scripts/production-preflight.checks.mjs` plus repository-standard verification. Database/API/SSH tests use isolated mocks. Production execution is explicitly not part of code verification.

## Plan

- [x] Implement fixed-resource inspection and fail-closed reporting.
- [x] Add isolated provider and workflow safety checks.
- [x] Complete standard verification and prepare a draft PR for parent review.

## Progress log

- 2026-10-21: Created isolated feature worktree from reviewed merged main; implemented metadata collector, negative-path tests and guarded workflow.

## Decision log

- 2026-10-21: Use a separate manual workflow so deployment cannot occur during inspection. Keep Node safety checks in `.checks.mjs` to avoid jsdom/Vitest collecting a Node-native test suite; automatic CI runs them explicitly.

## Rollback and remaining scope

Revert this additive workflow/tooling if needed; no production/data change to reverse. Actual backups/restore, approved deployment targets, migrations and rollout require evidence and subsequent parent review. Never interpret merge or a metadata query as deployment permission.


## Completion evidence

Focused Node safety suite:6 passed; YAML parsed and manual/main/repository/read-permission guards verified. npm run verify passed (333 application tests/35 files, build/typecheck). Initial documentation-heading and worktree dependency-symlink failures resolved; final build used offline installed dependencies.

Security self-review: fixed manual/main/repository guard, contents-read only, no arbitrary target/shell input, existing secret injection, no app imports or mutating production command, bounded requests and allowlisted output. SSH target trust and manual restore/rollout remain explicit limitations. No production workflow has been run; merge/deployment await parent review.
