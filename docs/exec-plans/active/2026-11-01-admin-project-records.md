# Admin project floor plans, milestones and documents

Status: active
Checkpoint: verified locally; publication and activation held for parent coordination
Owner: Codex
Created: 2026-11-01
Last updated: 2026-11-01

## Outcome

Open the org-admin floor-plan tab without the Something Broke boundary; show actual authorized
construction stages and durable project documents through the existing libraries. No customer
records are fabricated, replaced or deleted. Production activation remains blocked independently.

## Context

A real Next→Nest→PostgreSQL browser reproduction on the prior73 head failed with
useProjectAccess must be used inside a ProjectAccessProvider, from RevisionRequests inside
FloorPlansTab. Org-admin ProjectDetailView deliberately has no enclosing project provider.
The AI Planner tab supplied its own provider; Floor Plans did not.

Frontend main2d08118 still has the construction milestone placeholder and old documents surface.
Pending73 already replaces them with ProjectMilestones and ProjectDocuments, while merged backend82
adds atomic/idempotent writes and private document persistence. This is partly pending release,
not evidence of absent or corrupt customer rows. Production customer data and deployed app SHA
were not inspected. No default milestones or pretend documents are introduced.

## Scope

- In: fetched target-project drawing permissions/provider, saved-plan error/retry and scoped Studio
  link, read-only construction-tab visibility, document-overview refresh after confirmed writes,
  real admin-route and negative permission regression coverage, current-main integration.
- Out: platform-wide document access, new storage credentials, production data changes,
  document deletion, automatic replacement, merges and production deployment/retry.

## Plan

- [x] Reproduce the actual global error in the admin route before editing.
- [x] Fetch target permissions before rendering strict project-context consumers; never borrow grants.
- [x] Distinguish failed list/detail requests from truthful empty libraries; provide retries.
- [x] Preserve project context when opening Studio and private persisted drawing previews.
- [x] Expose construction reads for project:view; keep mutations behind milestone:edit and backend guards.
- [x] Reuse document upload/history/download/review and org/project entry points; refresh overview counts.
- [x] Focused unit and eight new desktop/mobile admin cases pass before final integration.
- [x] Integrate current frontend main2d08118 and use backend mainb2cdecf in the final fixture.
- [x] Final full repository/safety and paired browser gates recorded.
- [ ] Publish scoped73 update after parent resumes; no admin correction push has occurred.

## Acceptance criteria

Floor-plan access denial never fetches sessions/revisions. A foreign enclosing project's review
permission is not inherited. List/detail failures stay errors until confirmed successful reads.
A saved drawing opens from authenticated same-project storage and Studio retains the project ID.

Actual construction stages display read-only without edit controls for project viewers. Existing
paired acceptance covers persisted create, retained failed edits, update and confirmed deletion
for authorized staff. No persisted production rows are assumed or synthesized.

Org-admin overview opens the real project library. Valid synthetic files survive reload/download;
overview counts refresh after upload/review. Another account cannot list or download them and a
read-only homeowner cannot upload. Existing APIs enforce PDF/PNG/JPEG signatures and5MiB limits,
scoped bounded20-row history, immutable explicit versions, terminal reviews and atomic audit.

## Verification

- Focused unit:12 tests passed, including the real RevisionRequests consumer and actual project-viewer tab.
- New admin-route browser acceptance:8 desktop/mobile cases passed before final scoped Studio addition.
- Final npm verify:475 tests/66 files plus production build, TypeScript and harness passed.
- Final deployment/preflight safety:17 provider-free tests passed.
- Final paired browser acceptance:34/34 desktop/mobile cases passed against backend mainb2cdecf and the37-migration fixture, including all eight new admin cases and existing milestone CRUD/private-history journeys.

## Progress log

- 2026-11-01: Captured exact browser crash and preserved source stack evidence.
- 2026-11-01: Corrected target permissions/provider and request error states; added explicit private-preview
  and same-project Studio checks. Added project-viewer milestones and invalidated document overview caches.
- 2026-11-01: Existing82/74 repair commits29d8d3a/37ccd55 were merged by the parent with green CI.
  No PR merge, release trigger, production restore or deployment retry was performed here.

## Decision log

Keep the additional admin fix in a distinct commit on73, with current main integrated without
rewriting published history. No new backend migration is needed for this correction, but documents
and durable planner/milestone behavior require the compatible82 backend and applicable migrations.

Do not broaden platform-admin access through an org-admin layout or expose public document storage.
Per-project histories are paginated; the pre-existing org overview still aggregates all accessible
projects and remains a separate scalability item. Existing immutable history/no-delete behavior stays.

The parent requested a pause after final acceptance. Source and evidence are retained in local
commits on fix/admin-project-workflows-20261101. No additional publication, merge or release-trigger
commit is performed; native parent owns release coordination.

## Release blocker and handoff

Backend mainb2cdecf's automatic EC2 deployment stopped at combined install/build after a recovery backup.
The script did not reach apply migrations or PM2 restart. Because Nest deleteOutDir is true,
compiled artifacts may still have changed; no restart readiness or old-service health is claimed.
The cloud public health request returned403; it was not retried through another route.

Install-versus-build failure, process state, artifact integrity and actual migration readiness require
sanitized read-only EC2 diagnostics through an authorized existing transport. No root cause is proved,
no blind retry/reset/restore is performed, and frontend activation stays held by the parent.
