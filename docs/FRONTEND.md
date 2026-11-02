# Frontend Guide

Last verified: 2026-08-05

## Rendering and state

- Prefer server components for data loading and authorization.
- Add `"use client"` only where browser APIs, events, or client state are required.
- Keep project and organization selection in URL state through `lib/scope.tsx` so links remain
  reproducible.
- Use TanStack Query for client-managed remote state and invalidate the narrowest affected keys.
  Include `projectId` in project-scoped query keys so switching projects refetches.
- Keep domain UI together in `features/**`; keep broadly reusable primitives in `components/**`.

## Gating portal UI

Gate on permissions from `GET /projects/:id/me`, never on a role name — see the project
authorization section in `ARCHITECTURE.md`.

- `useProjectAccess().can(PERMISSIONS.boqView)` for a control or panel; `<Gate permission=…>` to
  render nothing without it; `<PermissionGate permission=… title=…>` when a whole route needs one
  permission.
- A missing permission means the surface is **absent**, not disabled with an error.
- Read project data with `fetchProjectResource(projectId, resource)` and treat `isForbidden(data)`
  as "hide this section". Never surface a 403 as a failure.
- Write project data with `writeProjectResource(projectId, resource, body)`, which applies the same
  403 and session-sync rules. Server side, back it with `proxyProjectWrite` (not `proxyProjectRead`),
  which validates the body with a zod schema and mirrors the upstream status and message. Keep those
  schemas non-`.strict()`: zod's key-stripping is what stops a stray field from failing the
  backend's reject-unknown validation.
- Add new permission strings to `PERMISSIONS` in `lib/permissions.ts` rather than inlining literals.

## Visual system

- Reuse the tokens and utilities in `app/globals.css` before adding one-off styles.
- Preserve the marketing/portal visual language and responsive behavior.
- New dark workflow surfaces reuse `Button dark`, `PageHeader dark`, and the project detail
  `TabSection` exported from `components/ui/section-panel.tsx`. The existing detail export
  delegates to that same shell.
- Opt new forms/cards into `feature-workspace` for scoped fields, native file/select controls,
  states and gold keyboard focus. `app/workspaces.css` is imported by the root layout after
  the global stylesheet; keep its rules scoped so existing planner canvases stay independent.
- Controls need visible hover, focus, active, disabled, loading, empty, and error states where
  applicable.
- Use semantic elements and accessible names. Keyboard operation is required for interactive UI.

## Verification

Run focused unit tests while iterating. For visible changes, test the affected desktop and mobile
journey with Playwright or the browser, and inspect the rendered result. `npm run test:e2e` starts
the app on `PORT` (3001 by default) with deterministic test authentication.

The production build is the final rendering gate because it catches Next.js server/client and
prerendering failures that type checking alone does not.
