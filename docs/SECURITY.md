# Security Boundaries

Last verified: 2026-08-05

## Authentication and authorization

- WorkOS/backend session cookies are HTTP-only and must not be copied into client state.
- Protected layouts authenticate before rendering. Admin routes additionally enforce role checks.
- Every API mutation must independently authorize and scope the caller; hiding a UI control is not
  authorization.
- Preserve organization and project scope through reads, writes, cache keys, and redirects.

## Data boundaries

- Parse external input with Zod or an equivalently explicit schema.
- Treat backend responses and AI-generated content as untrusted before using or persisting them.
- Do not accept identifiers as proof of access; resolve ownership/scope server-side.
- Avoid logging session cookies, authorization headers, personal data, secrets, or full AI prompts.

## Backend-served media

- Backend files are referenced by a same-origin `/api/v1/...` path so the session cookie is attached
  by the browser and no credential handling is needed in the component.
- A URL that arrives inside a backend or AI-generated payload is untrusted. Validate it against the
  expected path prefix before it reaches an `src` or `href`, and drop anything else — see
  `toImageSrc` in `features/ai-planner/lib/api.ts`.
- Do not add `images.remotePatterns` to `next.config.ts` to make such a URL render. That is what
  turns an arbitrary model-supplied URL into a request the browser will make.

## Secrets and browser exposure

- Secrets belong in environment configuration, never source, fixtures, or screenshots.
- `NEXT_PUBLIC_*` values are public browser configuration.
- Keep OpenAI, WorkOS, database, and backend credentials in server-only modules.
- Update `.env.example` with names and safe descriptions only; never commit live values.

Security-sensitive changes require focused negative tests for unauthenticated, unauthorized, and
cross-scope access where applicable.

## Account scope and internal records (2026-10-31)

Protected browser trees use a private cache per authenticated subject and active organization; the backend remains authoritative. Documents/estimate/proposal/contractor mutations use scoped locks and atomic audit. Homeowners cannot read draft proposals or private contractor contacts. Export uses bounded complete own-record pages; erasure requests never delete retained records. HTTP diagnostics exclude raw identifiers, query strings and errors. See [workflow boundaries](product-specs/remaining-workflows.md).
