# Product Surface Catalog

Last verified: 2026-10-29

## Public

- Editorial marketing home with dedicated About, Services, Projects, Locations, Contact, and
  franchise pages.
- The primary navigation uses page routes rather than in-page section anchors. Public pages share
  the responsive navigation, royal black/purple/gold/white architectural visual system,
  consultation CTA, and footer.
- Contact and franchise application flows.
- WorkOS sign-in/sign-up handoff and callback, followed by direct role-based dashboard routing for authenticated users.

## Homeowner portal

- Dashboard and recorded project analytics (schedule, payment milestones and BOQ totals).
- Project schedule, team, contractors, and live monitoring.
- Customer dashboard milestones are read-only, including the empty state; no milestone creation
  button is shown there.
- Daily site log: supervisors post a summary, headcount, weather and photos from the site page;
  homeowners see the feed and today's figures on Live Monitor, admins under Photos and Updates.
  Camera tiles appear only when the project has cameras provisioned.
- Designs, materials, BOQ estimation, payments, and AI planner.
- Planner-generated BOQ estimates use confirmed dimensions and a deterministic
  server engine. Homeowners see the preliminary range immediately; only an
  admin/QS-published verified version can be approved into the project BOQ.
- The AI planner is backed by the real backend service: it interviews the owner in chat, then
  generates a written plan and architectural drawings that persist across reloads.
  A generated plan can be revised floor by floor (rooms added, removed or moved, plus per-floor
  notes); only the floors that changed are redrawn.
- Account settings; organization admins can persist their registered state.
- Authenticated pages use a white-first workspace with royal purple navigation and primary actions,
  restrained gold premium/status accents, and shared responsive sidebar/topbar behavior.

## Platform administration

- Cross-organization/project dashboard.
- Project creation and project detail management.
- Payment and team operations; shared material/GST catalog with platform-only rate creation. Persisted project documents, private in-app notifications and account preferences are available; external delivery and platform-wide policy settings remain separate.
- Administration uses the same authenticated visual system while preserving role and organization
  scope.

This is a navigation-level catalog. Add a dedicated product spec before changing a complex workflow
or its acceptance criteria, then link it here. A product spec should state users, permissions,
happy path, failure/empty states, out-of-scope behavior, and verification evidence.

See [enquiry capture and honest operational states](enquiry-intake.md) for the audited behavior, CRM boundary and unavailable capabilities.

- [Design revision requests and review](design-revisions.md): homeowner requests, staff feedback and included quota.

## Homeowner overview

The dashboard summarizes schedule pace, milestone stages, payment totals and the
latest site log from existing project APIs. Payment cards respect `payment:view`;
loading and failed reads never claim no payment is due or no site update exists.
Project Insights are fixed rules over available data, not an AI/model call.
Overdue milestones require a specific day and never flag a target due today.
The customer milestone tab stays read-only; creation remains in the management UI.

- [Recorded project tools and recovery](recorded-project-tools.md): organization state, platform GST management, BOQ analysis, scoped staff planner, analytics and permission/conversion invariants.

- [Persisted project workflows and account controls](persisted-workflows.md): immutable documents, private in-app inbox, scoped privacy controls, durable planner jobs and shared request limits.

- [Remaining project and internal operations workflows](remaining-workflows.md): consultation/proposals, franchise triage, contractor planning, package drafts, privacy, diagnostics and recovery.
- [Account controls and erasure review](account-controls.md): complete bounded exports, tracking preferences, private caches and requests without deletion claims.
