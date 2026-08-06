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

Five, all project-scoped and all gated on `project:view`:

| Route | Method |
| --- | --- |
| `app/api/projects/[projectId]/ai-planner/chat` | POST |
| `app/api/projects/[projectId]/ai-planner/generate` | POST |
| `app/api/projects/[projectId]/ai-planner/drawings` | POST |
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

- `features/ai-planner/lib/planner-steps.ts` — eight steps, chip options,
  `REQUIRED_FIELDS`.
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

1. Answer all eight steps by chip; confirm Generate stays disabled until the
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

- **Generate produces text only. Every image is its own request.** `POST
  generate` returns the written plan, its rooms and the floor list in ~4s and
  renders nothing. `POST .../ai-planner/drawings` renders one named (floor, type)
  per call, and the client walks the floors sequentially.

  Two measurements forced this. One render is ~50s, so a multi-floor generate
  could not fit a request window; rendering floors concurrently to make it fit
  provoked transient upstream failures — a bodyless `520`, or `TypeError:
  terminated` from a socket closing mid-body — on roughly one call in four, and
  each one silently cost a floor. Sequential single-image requests avoid both:
  4 floors drew 4/4 in 164s total with no failures, where the concurrent version
  took 306s and needed a retry to reach 4/4.

  Consequences: the drawing-type interview step and `MAX_DRAWINGS` are gone
  (`floors`, capped at 5, is the whole budget); `generate`'s `maxDuration` dropped
  from 300 to 60; `IMAGE_CONCURRENCY`, `inBatches` and the per-floor retry loop
  are deleted; the Designs page grew per-floor generate controls; and the same
  endpoint serves the first render, the overlay, and the retry.

- **`maxRetries` on the image client must stay above 0.** Setting it to 0 to bound
  latency cost a floor per generate: the SDK's request-level retry is what
  recovers the `520`. Pinned by a test, because the mistake looked reasonable.

- **The plan carries `floors`, not just its drawings.** A floor whose render
  failed is skipped rather than fatal, which previously made it invisible — ask
  for two storeys, get one drawing, no explanation. Listing every intended floor
  is what lets the UI show the gap and redraw just that one.

- **Overlay specs are re-derived, never stored.** `POST drawings` re-runs
  `normalize` + `allocateRoomsToFloors` over the session's saved preferences to
  rebuild the floor's rooms and layout lock. Sound only because the allocator is
  deterministic — that property is now load-bearing, not just tidy. A session
  with `preferences_json === '{}'` (a chat-only thread) is rejected up front,
  matching how `DesignsService` draws the same line.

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

This app deploys to Vercel, so `maxDuration` in the generate route is the real
ceiling, not a reverse proxy — the earlier note here assumed the self-hosted
standalone build and was wrong. Vercel kills the function at `maxDuration` and
answers with its own `FUNCTION_INVOCATION_TIMEOUT` 504, so `GENERATE_TIMEOUT_MS`
is derived from `maxDuration` to fire first and return our own message. 300s is
the Fluid Compute default on every plan and the cap on Hobby; Pro/Enterprise
allow up to 800s. Confirm Fluid Compute is enabled — without it a Hobby function
caps at 60s, which no generate can meet.

The backend is a long-lived container, so it keeps rendering after the function
is killed and still persists the session. That is what makes the client's
"check for plan" recovery correct rather than wishful.

`components/layout/Dashboard-sidebar.tsx` is still unused dead code carrying a
stale "NEW"-badged AI Planner entry, while the live nav is
`components/layout/Dashboard-navbar.tsx`. Deleting it is correct but belongs in
its own commit so this diff stays reviewable.
