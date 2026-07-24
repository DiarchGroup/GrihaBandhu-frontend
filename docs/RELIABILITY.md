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
3. `npm run db:up`
4. `npx prisma migrate deploy && npx prisma db seed`
5. `npm run dev`
6. `npm run verify` before handoff

Use a distinct `PORT` for concurrent worktrees. PostgreSQL state is shared unless the worktree uses
a distinct `DATABASE_URL`; avoid parallel destructive seed or migration experiments against the
same database.

## Production feedback loop

GitHub Actions is the required repeatable gate. The release workflow publishes a standalone
container only from `main`. A successful image build does not by itself verify authentication,
external backend reachability, WorkOS configuration, or production database migrations; those
must be checked in the deployment environment.
