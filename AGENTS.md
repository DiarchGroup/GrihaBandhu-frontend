# GrihaBandhu Agent Guide

This file is a map, not the full manual. Read only the documents relevant to the task.

## Start here

1. Inspect `git status --short --branch`; preserve unrelated changes.
2. Read `ARCHITECTURE.md` for system boundaries.
3. Use `docs/README.md` to find product and engineering sources of truth.
4. For work spanning multiple areas or sessions, create an execution plan from
   `docs/exec-plans/TEMPLATE.md`.
5. Run the narrowest useful checks while iterating, then `npm run verify` before handoff.

## Commands

- Install: `npm ci`
- Start dependencies: `npm run db:up`
- Develop: `npm run dev` (defaults to port 3001; override with `PORT`)
- Unit tests: `npm test`
- Type check: `npm run typecheck`
- Production build: `npm run build`
- Browser tests: `npm run test:e2e`
- Harness/docs check: `npm run harness:check`
- Full local gate: `npm run verify`

## Non-negotiable invariants

- Treat request bodies, URL parameters, backend responses, and AI output as untrusted boundaries.
- Keep server-only code in `lib/server/**`; never import it into client components.
- Preserve authentication, organization, role, and project scope on every protected data path.
- Use repository modules from `lib/server/repositories/**` for local persistence behavior.
- Keep route handlers thin: validate, authorize/scope, delegate, and translate errors.
- Do not expose secrets through `NEXT_PUBLIC_*`, browser bundles, logs, or fixtures.
- Add or update tests with behavior changes. For UI changes, verify the affected flow in a browser.
- Update the relevant source-of-truth document when architecture, product behavior, commands, or
  operational assumptions change.

## Sources of truth

- Architecture: `ARCHITECTURE.md`
- Frontend conventions: `docs/FRONTEND.md`
- Product surface catalog: `docs/product-specs/index.md`
- Reliability and operations: `docs/RELIABILITY.md`
- Security boundaries: `docs/SECURITY.md`
- Quality status: `docs/QUALITY_SCORE.md`
- Design decisions and principles: `docs/design-docs/index.md`
- Active plans and debt: `docs/exec-plans/active/`, `docs/exec-plans/tech-debt-tracker.md`

When code and documentation disagree, verify runtime behavior, fix the code or document as part of
the same change, and record any deliberate exception in an execution plan.
