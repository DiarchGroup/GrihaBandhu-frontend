# Architecture

Last verified: 2026-10-21

## System context

GrihaBandhu is a Next.js 16 application with three user-facing surfaces:

- Public marketing pages under `app/(marketing)`.
- Authenticated homeowner/project pages under `app/(client-portal)`.
- Role-gated platform administration under `app/(orgadmin)`.

The frontend has one persistence path: the standalone backend. It owns no database.

1. Browser reads and simple writes reach the backend through `/api/v1/**` rewrites.
2. `app/api/**` routes are a thin BFF: they validate, check project permission, and forward to
   the backend via `lib/server/project-access.ts`. They never persist anything themselves.


## Runtime flow

```text
Browser
  -> Next.js page/layout
     -> server component or client feature
        -> app/api route -> validation -> repository -> Prisma -> PostgreSQL
        -> /api/v1 rewrite -> standalone backend
```

WorkOS session state is owned by the standalone backend. Protected layouts call
`getAuthenticatedUser()`. The portal requires a signed-in user; superadmin routes additionally
require `isAdminUser()`.

## Project authorization

Everything inside `app/(client-portal)` gates on **permissions**, never on a role name. The backend owns
the role→permission mapping, so adding a role needs no frontend change.

```text
(client-portal)/layout.tsx
  -> resolveProjectId()                     GET /api/v1/projects/mine
  -> fetchProjectAccess(projectId)          GET /api/v1/projects/:id/me
  -> <ProjectAccessProvider>                lib/client/project-access-context.tsx
       -> useProjectAccess().can("boq:view")
```

`resolveProjectId()` uses `/projects/mine` (the caller's *assigned* projects), not `GET /projects`
(the caller's *organization*). Customers are not entitled to the org-wide list. The session is not a
source of project identity: `/auth/me` returns identity and permissions only, so `project_id` is
empty there rather than a placeholder — a fake id reads as a real project and surfaces as a bogus
"no access to this project" screen.

- `lib/permissions.ts` holds the permission vocabulary (`PERMISSIONS`) and pure predicates. It
  coerces the untrusted `/me` payload via `toProjectAccess()` and fails closed on anything
  malformed.
- `lib/server/project-access.ts` classifies backend status codes into `unauthenticated` (401),
  `forbidden` (403), `not-found` (404), and `unavailable`. Each maps to a distinct UI: redirect to
  login, hide the feature, "no access to this project", or retry.
- Project-scoped reads proxy through `app/api/projects/[projectId]/**`, which re-checks the
  required permission server-side before calling the backend. A client hitting the route directly
  still gets 403.
- On the client, `fetchProjectResource()` resolves 403 to the `FORBIDDEN` sentinel so callers hide
  a section instead of showing an error, and retries once through `/api/session/sync` on 401
  before bouncing to login.
- Writes use the parallel pair `backendWrite()` and `proxyProjectWrite()`, plus
  `writeProjectResource()` on the client. They keep the same cookie-rotation retry and 403 rules as
  the read path, and additionally carry the upstream status and message through, so a `201` stays a
  `201` and a backend validation or service message reaches the user instead of being flattened.
- Files served by the backend are referenced by their same-origin `/api/v1/...` path, which the
  `next.config.ts` rewrite forwards, so the browser attaches the session cookie itself. A URL that
  arrives inside a backend or model-generated payload is validated against its expected path prefix
  before it reaches an `src` — see `toImageSrc` in `features/ai-planner/lib/api.ts`.
- Role names from `/me` (`project.roles[].name`) are display-only.

Payment triggering (`payment:trigger_request`) is intentionally not implemented; the backend
permission is not finalized, so that surface stays hidden.

## Dependency direction

Prefer dependencies in this direction:

```text
app pages/layouts -> features/components -> lib public helpers
app/api routes -> validation/auth/scope -> backend (/api/v1)
```

- Client components must not import `lib/server/**`.
- Route handlers hold no persistence; data lives behind the backend API.
- Cross-cutting authentication and project scope must be resolved before forwarding a mutation.

## Key directories

- `app/`: Next.js routes, layouts, and route handlers.
- `features/`: cohesive feature UI and client-side behavior.
- `components/`: shared layout, auth, provider, and UI components.
- `lib/`: shared helpers and client-safe models.
- `lib/server/`: server-only auth, backend access, and validation.
- `e2e/`: browser-level acceptance tests.
- `docs/`: versioned product, engineering, quality, and plan knowledge.

## Deployment

CI validates the harness, builds, type-checks, and runs unit tests. Vercel deployment and GHCR
image publication require explicit manual workflow invocation; image publication is restricted to
`main`. Frontend owns no database: backend migrations are separately reviewed and applied before
any later production rollout. Environment contracts are documented in `.env.example`; production
secrets remain outside the repository.

## Audit corrections (2026-10-21)

Milestones use `/api/v1/projects/:projectId/milestones`; creation requires `milestone:edit` and sends only the milestone DTO, never `project_id`. Empty permission lists deny protected operations. Backend failures remain failures: project cookies and demo-shaped identifiers cannot grant permissions or synthesize project, financial or camera facts. Real demo projects use the backend onboarding and project APIs.
