# Enquiry capture and intake visibility

Last verified: 2026-10-21

The marketing hero leads to anonymous consultation at `/contact?source=hero`; dashboard access is secondary. Contact preserves the existing anonymous backend API and structured metadata. It collects contact details, city, plot size, construction intent, source, timeframe and permission to respond/hand off to Diarch360. Source is self-reported. A client UUID is reused for an unchanged failed/unconfirmed submission. Success requires a backend capture reference, never a timer or local state alone; no response-time promise is made.

`/platformadmin-intake` is under the existing platform-admin layout. Its BFF rechecks identity/admin access and the backend independently enforces the same boundary. The queue displays saved enquiries, consent, intake history and pending/sending/uncertain/failed/synced/blocked handoff states. Handoff controls are disabled unless server availability confirms configuration. A successful handoff means a lead was acknowledged by Diarch360, not that any notification was sent. Sales stages, owner and next action are managed in Diarch360; no two-way sync is represented.

## Honest operational surfaces

Payments retain the gold portal design, illustrated summary cards and expandable milestone timeline, using recorded backend milestones/totals. Scheduled balance means scheduled total less recorded paid, not escrow or bank funds. Dates, status and project-team notes come from milestone records. Manual confirmation is explicit; online checkout, unsupported certification claims, simulated payment actions and invented analytics are absent. Loading, retry and empty states remain visible. Site monitoring uses backend camera metadata and persisted site logs; it does not show stock imagery as a video stream or simulate recording, snapshots or AI detection. Recorded project analytics and organization registered-state settings are available through existing backend contracts (see [recorded project tools](recorded-project-tools.md)). Market prices, contractor dispatch, project automation settings and external notification sending remain unavailable where no persistence/delivery contract exists. Real homeowner designs and revision requests remain available. The project document library now persists immutable uploads and reviews; document/planner events feed a private in-app inbox (see [persisted workflows](persisted-workflows.md)). Unverified registration, escrow, banking/security certification and package guarantees have been removed from the corrected surfaces.

Demo onboarding, real AI providers, estimates/versions/approval and conversion continue to use existing modules. Backend project failures never synthesize facts or grant permissions based on cookies or demo-shaped IDs.

## Verification and limits

Unit/API tests enforce scope and permission denials and validate untrusted queue data. Playwright `e2e/audit-intake.spec.ts` covers the desktop/mobile contact and admin handoff journey with fixture responses. The admin browser test uses the existing development-only `PLAYWRIGHT_TEST_ADMIN=true` identity. Live provider/CRM delivery, shared database changes and production deployment are separate and were not performed.
