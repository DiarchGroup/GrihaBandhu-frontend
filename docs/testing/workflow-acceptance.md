# Browser and persisted workflow acceptance

Frontend CI has two independent jobs: application build/types/unit checks, and provider-free
desktop/mobile acceptance through `playwright.features.config.ts`. The latter uses this
repository's loopback HTTP fixture and installs Chromium. Failed browser traces/reports are
retained for seven days. No backend checkout, provider credential or production URL is used.

Run the same standalone browser job locally:

```sh
npm ci
npx playwright install --with-deps chromium
npm run test:e2e:features
```

This gate proves the frontend against a deterministic HTTP contract; it is not evidence of
real database persistence. The backend's separate PostgreSQL acceptance gate is documented in
`GrihaBandhu-backend/docs/testing/workflow-acceptance.md` and refuses remote/shared databases.

For actual browser → Next → Nest → PostgreSQL → private-disk acceptance, check out the exact
matching reviewed repositories side by side, prepare the fresh backend fixture, then run:

```sh
npm run test:e2e:workflows
```

The config starts the provider-free backend fixture at loopback `4314`, Next at `3004`, and
uses only disposable `localhost:5439/grihabandhu_fixture`. Do not run a database suite that
resets the same fixture while this browser gate is active. Record both repository commit IDs
with the results. The paired real-backend browser gate remains final-local until an approved,
existing companion ref is available for CI; frontend CI must not silently test new features
against stale or unmerged remote backend code.

Current fixtures exercise stored documents/reviews/history, account preferences/export,
planner interruption/recovery, milestones, internal consultation/proposal/franchise paths,
erasure-request review, contractor planning, package publication/versioning and operational
readiness. The paired suite has 17 scenarios in each desktop/mobile viewport (34 total).
Configured analytics are disabled. Live identity/provider/outreach/payment/streaming behavior
and production migration execution are outside these provider-free gates.

## Visual consistency acceptance

After preparing the same disposable backend fixture described above, run:

```sh
npm run test:e2e:visual
```

This separate 26-case suite captures ten feature surfaces and an established reference on desktop
and mobile, controlled document loading/error states, and a 320px dark-scheme/reduced-motion pass.
It checks document width, runtime errors and keyboard access without changing permission or API
behavior. It is a local review gate; it is not currently included in the CI workflow. Existing CI retains the standalone contract-browser job and the separate backend PostgreSQL
gate; the paired real-backend browser gate remains local.

Captures are under `test-results/visual-evidence/ui-after` by default. Set `VISUAL_EVIDENCE_DIR`
to retain them outside Playwright's cleaned output directory. `VISUAL_PHASE=before` collects a
reference baseline without the new layout assertions; use the default `after` phase for acceptance.
Use synthetic fixtures only. Review and crop captures before sharing; never share account/customer
or payment details. An installed Chromium can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
