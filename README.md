# GrihaBandhu Portal

Next.js 16 frontend for GrihaBandhu — home construction management for homeowners, with a
role-gated platform admin surface.

Three user-facing surfaces:

- `app/(marketing)` — public pages
- `app/(client-portal)` — authenticated homeowner/project pages
- `app/(orgadmin)` — admin, role-gated

Feature modules: AI planner, BoQ estimator, live monitor (`features/`).

## Stack

React 19 · Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Prisma 7 + PostgreSQL 17 ·
TanStack Query · Zustand · Zod · OpenAI · Vitest · Playwright

## Getting started

```bash
npm ci
cp .env.example .env.local   # fill in WorkOS and OpenAI values
npm run dev                  # http://localhost:3001 (override with PORT)
```

WorkOS handles identity and is owned by the standalone backend; `NEXT_PUBLIC_API_BASE_URL` points
at it. Full environment contract lives in `.env.example`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3001 |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Production build |
| `npm run verify` | Full local gate: harness check, tests, build, typecheck |
| `npm run knip` | Unused code and dependency scan |

Run `npm run verify` before opening a PR.

## Data paths

1. Identity and platform APIs — `/api/v1/**` rewrites to the standalone backend, via
   `lib/server/backend.ts` and `lib/server/auth.ts`.
2. BFF routes — `app/api/**` validate, check project permission, and forward to the backend.
   The frontend owns no database.

Client components must never import `lib/server/**`.

## Deployment

CI builds, type-checks, and runs unit and preflight-safety tests. Vercel deployment and GHCR
publication require separate manual workflows; merging does not deploy. Before rollout, run the
[read-only production preflight](docs/production-preflight.md) and review backend migrations and
backup/rollback evidence. Production secrets stay out of the repo.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — system boundaries and dependency direction
- [AGENTS.md](AGENTS.md) — contributor and agent working rules
- [docs/README.md](docs/README.md) — index of product and engineering sources of truth
- [docs/FRONTEND.md](docs/FRONTEND.md) · [docs/SECURITY.md](docs/SECURITY.md) ·
  [docs/RELIABILITY.md](docs/RELIABILITY.md)
