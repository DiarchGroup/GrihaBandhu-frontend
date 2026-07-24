# Frontend Guide

Last verified: 2026-07-24

## Rendering and state

- Prefer server components for data loading and authorization.
- Add `"use client"` only where browser APIs, events, or client state are required.
- Keep project and organization selection in URL state through `lib/scope.tsx` so links remain
  reproducible.
- Use TanStack Query for client-managed remote state and invalidate the narrowest affected keys.
- Keep domain UI together in `features/**`; keep broadly reusable primitives in `components/**`.

## Visual system

- Reuse the tokens and utilities in `app/globals.css` before adding one-off styles.
- Preserve the marketing/portal visual language and responsive behavior.
- Controls need visible hover, focus, active, disabled, loading, empty, and error states where
  applicable.
- Use semantic elements and accessible names. Keyboard operation is required for interactive UI.

## Verification

Run focused unit tests while iterating. For visible changes, test the affected desktop and mobile
journey with Playwright or the browser, and inspect the rendered result. `npm run test:e2e` starts
the app on `PORT` (3001 by default) with deterministic test authentication.

The production build is the final rendering gate because it catches Next.js server/client and
prerendering failures that type checking alone does not.
