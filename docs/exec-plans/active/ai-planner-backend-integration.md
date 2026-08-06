# AI Planner backend integration

Status: active
Last verified: 2026-08-05

## Outcome

`/ai-planner` is wired to the real backend planner. The user is interviewed in
chat with quick-reply chips, free-typed questions get advice without losing the
user's place in the interview, and once the required answers are in the backend
generates a plan plus architectural drawings that render in the canvas and
survive a page reload.

The frontend's own duplicate planner is gone.

## Plan

### What was removed

- `lib/server/ai.ts` — a second, weaker planner: OpenAI Responses API, a
  module-level in-memory `Map` for session history (lost on restart, wrong across
  instances), `projectId` accepted but never used, and no image generation at all.
- `app/api/ai-planner/{chat,generate}/route.ts` — both resolved the project as
  `user?.project_id || DEFAULT_PROJECT_ID`, and `lib/server/auth.ts` documents
  `project_id` as always empty, so every request used the literal
  `GRB-2026-0412`. Repointing them would have kept a route whose project scope
  was a fiction.
- The `openai` dependency, and `OPENAI_*` from `.env.example`. The backend owns
  the model keys now.
- From `planner-shell.tsx`: the mocked wizard, the fake `setTimeout` replies, the
  Unsplash images, and every invented metric — the cost breakdown, "15% under
  budget", the LEED/Sustainability card, and the Energy and Layout scores. None
  of those has a field in the API, and a placeholder number reads as a
  measurement.
- `Message.isStreaming` and `Message.type`, which nothing consumed. There is no
  streaming anywhere in the repo and none was added.
- The two `animate-in fade-in slide-in-from-bottom-8` class strings, which were
  silent no-ops (`tailwindcss-animate` is not installed).

### Transport

Every pre-existing layer was GET-only, so writes needed a path:

- `backendWrite` in `lib/server/project-access.ts`, a sibling of `backendFetch`
  sharing one extracted `sendWithRotation` helper. It returns the upstream status
  so a 201 stays a 201, and flattens Nest's error body — including the
  validation `message` array — so the planner's real text reaches the user.
- `proxyProjectWrite` in `app/api/projects/[projectId]/_proxy.ts`, beside
  `proxyProjectRead`, sharing an extracted `assertPermission`.

### Routes

Four, all project-scoped and all gated on `project:view`:

| Route | Method |
| --- | --- |
| `app/api/projects/[projectId]/ai-planner/chat` | POST |
| `app/api/projects/[projectId]/ai-planner/generate` | POST |
| `app/api/projects/[projectId]/ai-planner/sessions` | GET |
| `app/api/projects/[projectId]/ai-planner/sessions/[sessionId]` | GET |

There is no `planner:*` permission because the backend emits no such string from
`/projects/:id/me`; gating on one would hide the feature from everyone forever.

### Images

Drawings render as a plain `<img src="/api/v1/projects/.../ai-planner/images/...">`.
`next.config.ts` already rewrites `/api/v1/*` to the backend, so the URL is
same-origin: the `wos_session` cookie rides along automatically and
`<a download>` works. `next.config.ts` needs no change, and specifically must
not gain `images.remotePatterns`.

The reference arrives inside AI-generated output, so `toImageSrc` accepts only a
path under this project's own planner prefix and discards everything else —
foreign origins, `javascript:`, `data:`, protocol-relative URLs, and another
project's prefix. Adding `remotePatterns` is precisely what would make rendering
an arbitrary AI-supplied URL possible.

### The interview

A declarative step array plus a pure reducer, no zustand:

- `features/ai-planner/lib/planner-steps.ts` — nine steps, chip options,
  `REQUIRED_FIELDS`, `MAX_DRAWINGS`.
- `features/ai-planner/lib/planner-machine.ts` — reducer and selectors, with no
  React import so it tests as plain functions.
- `features/ai-planner/hooks/use-planner.ts` — `useReducer` plus the queries and
  mutations.

Two rules carry the design. Free-typed advice actions touch only `transcript`
and `sessionId`, so a question cannot advance or rewind the interview. And
readiness is key presence, not truthiness, so `specials: []` after choosing
"None" counts as answered.

## Verification

| Check | Result |
| --- | --- |
| `npm run build` | Pass — all four routes registered |
| `npx tsc --noEmit` | Pass |
| `lib/server/project-access.test.ts` | Pass, 33 tests (19 pre-existing unchanged) |
| `features/ai-planner/lib/planner-machine.test.ts` | Pass, 32 tests |
| `features/ai-planner/lib/api.test.ts` | Pass, 26 tests |
| `npm run knip` | No new findings; `openai` gone |
| `lib/server/repositories.test.ts` | 5 failures, pre-existing — verified identical at `HEAD`; they need a seeded local Postgres |
| End-to-end against a local backend | Pending — needs the backend running with a real `OPENAI_API_KEY` |

The end-to-end pass still to run:

1. Answer all nine steps by chip; confirm Generate stays disabled until the
   fifth required field and that its tooltip names what is missing.
2. Mid-interview, type a free-form question. A reply appears, the same interview
   question is still pending, and `sessionId` is now set.
3. Generate. Confirm the plan, the rooms-by-floor list, the KPIs, and the
   gallery. In DevTools, each image request must be same-origin
   `/api/v1/projects/<id>/ai-planner/images/…` and carry `wos_session`.
4. Filter chips, thumbnail switching, Download filename, Maximize in a new tab.
5. **Reload the page.** Plan, images and transcript must return via the two GETs.
6. Unset the backend's `OPENAI_API_KEY` and generate: expect a text plan with the
   gallery's explicit empty state, or the 503 text in the toast.
7. Stop waiting mid-generate, then Check for plan.

## Progress log

- 2026-08-05: Transport, routes, client layer, state machine and UI landed.
  Build, typecheck, knip and all planner tests pass. The duplicate frontend
  planner is deleted. End-to-end verification is pending a running backend.

## Decision log

- **Guided chips over LLM extraction.** The backend exposes no
  "requirements complete" signal — no flag, no status, no extracted slots — so
  that state machine has to live here. Chips write into the answers object
  deterministically, which costs nothing and cannot mis-parse. Consequence: a
  user who describes everything in prose still has to confirm via chips.

- **Replaced the unscoped routes instead of repointing them.** Their project
  scope was a hardcoded constant. Consequence: `DEFAULT_PROJECT_ID` is no longer
  re-exported from `lib/server/repositories/index.ts`.

- **`backendWrite` as a sibling, not a change to `backendFetch`.** The ok branch
  of `BackendResult` is asserted with `toEqual` in the existing test, so adding a
  status field there would have broken it. Consequence: two result types, with
  the retry logic shared through one helper.

- **Parse and re-serialize in the proxy rather than piping `res.body`.** The hop
  has to read `Set-Cookie` and normalise the error envelope to `{ error }`, which
  is the contract `lib/client/project-data.ts` reads. Payloads are small now that
  drawings are URLs.

- **`MAX_DRAWINGS = 4`.** The backend renders each drawing serially with a 60s
  model timeout, so an unbounded request runs for many minutes. Enforced in the
  chip tray and again in the route. Consequence: a 4-floor plan gets one drawing
  type per request.

- **An abort is not a failure.** Plans are persisted server-side, so a stopped or
  timed-out request may have succeeded. The UI offers "Check for plan" rather
  than reporting an error. Consequence: one more state, `aborted`.

- **No lightbox.** `target="_blank"` is the browser's own image viewer: no new
  dependency and no focus-trap, Escape-handling or scroll-lock work.

- **Schemas stay non-`.strict()`.** Zod's default key-stripping is the guard
  against the backend's `forbidNonWhitelisted` validation — a stray client field
  is dropped here instead of 400ing upstream.

- **Plain text for model replies, with `whitespace-pre-line`.** There is no
  markdown renderer, and rendering model output as HTML is not an option worth
  the risk. Consequence: markdown syntax shows literally.

## Handoff

The reverse proxy in front of the container must allow a read timeout longer than
the generate budget. An ALB or nginx default of 60s kills a multi-minute generate
regardless of `maxDuration` or the client timeout — `maxDuration` is inert on
this self-hosted standalone build anyway. This is a deploy-side change, not a
code one.

`components/layout/Dashboard-sidebar.tsx` is still unused dead code carrying a
stale "NEW"-badged AI Planner entry, while the live nav is
`components/layout/Dashboard-navbar.tsx`. Deleting it is correct but belongs in
its own commit so this diff stays reviewable.
