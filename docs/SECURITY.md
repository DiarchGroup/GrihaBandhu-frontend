# Security Boundaries

Last verified: 2026-07-24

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

## Secrets and browser exposure

- Secrets belong in environment configuration, never source, fixtures, or screenshots.
- `NEXT_PUBLIC_*` values are public browser configuration.
- Keep OpenAI, WorkOS, database, and backend credentials in server-only modules.
- Update `.env.example` with names and safe descriptions only; never commit live values.

Security-sensitive changes require focused negative tests for unauthenticated, unauthorized, and
cross-scope access where applicable.
