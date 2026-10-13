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

GitHub Actions is the required repeatable gate. The release workflow publishes a standalone
container only from `main`. A successful image build does not by itself verify authentication,
external backend reachability, WorkOS configuration, or production database migrations; those
must be checked in the deployment environment.
