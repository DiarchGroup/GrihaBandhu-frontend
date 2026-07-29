# Unify authenticated pages with the royal GrihaBandhu visual system

Status: completed
Owner: Codex
Created: 2026-07-28
Last updated: 2026-07-28

## Outcome

All homeowner and platform-admin pages use a predominantly white interface with royal purple
navigation/actions and restrained gold accents. Authentication, routing, permissions, and feature
behavior remain unchanged. Success is observed by opening representative homeowner and admin pages
at desktop and mobile widths and seeing the same shared shell and color hierarchy.

## Context

The public marketing site now uses a black, purple, gold, and white architectural identity. The
authenticated layouts in `app/(portal)` and `app/(superadmin)` still contain older gray, blue, green,
and mixed one-off styling. Shared navigation lives in `components/layout/**`; feature surfaces live
under both route groups and `features/**`. `ARCHITECTURE.md`, `docs/FRONTEND.md`, and
`docs/product-specs/index.md` are the governing sources of truth.

## Scope

- In: homeowner shell, admin shell, shared dashboard navigation, cards, controls, states, and page
  backgrounds; focused route checks; documentation.
- Out: authentication contracts, repository/data behavior, API handlers, permissions, feature
  behavior, and database migrations.

## Plan

- [x] Inventory shared shells and high-frequency legacy colors.
- [x] Introduce scoped royal portal tokens and shared white-surface rules.
- [x] Update homeowner and admin navigation components to use the shared hierarchy.
- [x] Check representative routes and repair high-visibility page-specific color conflicts.
- [x] Run the production build and focused browser verification where local auth permits.
- [x] Update sources of truth and move this plan to completed.

## Acceptance criteria

- Homeowner and admin shells have white content surfaces with subtle purple-tinted page backgrounds.
- Primary navigation, active states, avatars, and primary actions use royal purple.
- Gold is limited to badges, highlights, focus rings, progress emphasis, and premium status.
- Text and controls remain readable, keyboard focus remains visible, and mobile navigation works.
- Protected pages remain protected and role routing remains unchanged.
- Production build and type checking pass.

## Verification

- `npm run build`
- `npm run typecheck`
- Use deterministic test authentication or existing local authentication to inspect `/dashboard`,
  `/designs`, `/materials`, `/payments`, `/admin-dashboard`, and `/admin-projects`.

## Progress log

- 2026-07-28: Created plan and began shared shell/color inventory.
- 2026-07-28: Added scoped portal tokens, converted shared homeowner/admin navigation, and mapped
  legacy admin blue treatments to royal purple.
- 2026-07-28: Verified the homeowner shell and `/dashboard`, `/designs`, `/materials`, `/payments`,
  `/live-monitor`, `/ai-planner`, and `/boq` with deterministic authentication. Desktop and mobile
  checks found no horizontal overflow or broken images; the mobile drawer opened correctly.
- 2026-07-28: Production build and harness validation passed. Plan completed.

## Decision log

- 2026-07-28: Keep the public site cinematic and dark while making authenticated workspaces
  predominantly white; this preserves brand continuity without reducing dashboard legibility.
- 2026-07-28: Apply the new palette through scoped shared tokens and shell components before
  touching individual workflows, minimizing behavioral risk.

## Risks and rollback

Broad CSS overrides can accidentally reduce contrast or recolor semantic error/success states.
Overrides remain scoped under `.dashboard-portal`, and semantic red/green feedback stays intact.
Rollback is limited to the scoped stylesheet block and shared layout class changes.
