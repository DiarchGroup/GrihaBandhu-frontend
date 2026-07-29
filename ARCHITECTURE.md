# Architecture

Last verified: 2026-07-24

## System context

GrihaBandhu is a Next.js 16 application with three user-facing surfaces:

- Public marketing pages under `app/(marketing)`.
- Authenticated homeowner/project pages under `app/(portal)`.
- Role-gated platform administration under `app/(superadmin)`.

The frontend currently has two data paths:

1. Backend-owned identity and platform APIs are reached through `/api/v1/**` rewrites and
   server-side helpers in `lib/server/backend.ts` and `lib/server/auth.ts`.
2. App-owned feature APIs under `app/api/**` use repositories in
   `lib/server/repositories/**`, backed by Prisma/PostgreSQL.

`lib/server/db.ts` is a legacy SQLite implementation. Do not extend it for new behavior; migration
or removal should be handled through an execution plan because existing callers may remain.

## Runtime flow

```text
Browser
  -> Next.js page/layout
     -> server component or client feature
        -> app/api route -> validation -> repository -> Prisma -> PostgreSQL
        -> /api/v1 rewrite -> standalone backend
```

WorkOS session state is owned by the standalone backend. `proxy.ts` applies AuthKit handling, while
protected layouts call `getAuthenticatedUser()`. The portal requires a signed-in user; superadmin
routes additionally require `isAdminUser()`.

## Dependency direction

Prefer dependencies in this direction:

```text
app pages/layouts -> features/components -> lib public helpers
app/api routes -> validation/auth/scope -> lib/server/repositories -> Prisma
```

- Client components must not import `lib/server/**`.
- Route handlers should not contain persistence queries when a repository can own them.
- Repository modules may depend on Prisma and shared server helpers, but not on UI modules.
- Cross-cutting authentication and scope must be resolved before a repository mutation.

## Key directories

- `app/`: Next.js routes, layouts, and route handlers.
- `features/`: cohesive feature UI and client-side behavior.
- `components/`: shared layout, auth, provider, and UI components.
- `lib/`: shared helpers and client-safe models.
- `lib/server/`: server-only auth, backend access, validation, and persistence.
- `prisma/`: canonical PostgreSQL schema, migrations, and seed data.
- `e2e/`: browser-level acceptance tests.
- `docs/`: versioned product, engineering, quality, and plan knowledge.

## Deployment

CI provisions PostgreSQL, applies migrations, seeds, builds, type-checks, and runs unit tests.
Pushes to `main` build and publish the standalone Docker image to GHCR. Environment contracts are
documented in `.env.example`; production secrets must remain outside the repository.
