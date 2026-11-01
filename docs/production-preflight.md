# GrihaBandhu Vercel preflight

Status: implemented; separate read-only diagnostic
Owner: Deployment engineering
Last verified: 2026-10-21

The workflow uses only the existing `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` secret injection from deployment. It sends exactly scoped GET requests to Vercel's documented project `/v9/projects/{id}` and production rollback-candidate `/v7/deployments` metadata resources. Team scope, project/account identity and historical project name `griha-bandhu-frontend` are checked. Redirects are refused and requests time out after ten seconds. Missing configuration makes no request; identity mismatch prevents the second request.

The report includes hashed configured IDs, root-directory agreement, current production deployment ID/validated commit, and a distinct READY production rollback candidate for the same project. It excludes response environment/configuration secrets, arbitrary metadata, API response bodies and errors. Conflicting source commit metadata is unverified. Backend migration readiness and actual rollback procedure remain explicit blockers. No CLI installation, environment API, deployment, alias change or project-setting mutation occurs.

API contracts: [project metadata](https://vercel.com/docs/rest-api/projects/find-a-project-by-id-or-name), [deployment metadata](https://vercel.com/docs/rest-api/deployments/list-deployments).

## Manual diagnostic run

In this repository's GitHub **Actions**, choose **Read-only production preflight**, **Run workflow**, branch **main**, then **Run workflow**. Do not select the deployment/release workflow. The repository, main-branch and manual-event guards reject other contexts; there are no target or shell inputs. An authorized Actions operator must dispatch it because the connected tools expose no dispatch operation.

Review the sanitized JSON in the job log/step summary. `deploymentReady` is always false: this evidence collector never approves or starts a deployment. Exit code 2/red status is intentional even when metadata collection succeeds: this tool cannot attest restore, runtime provenance or human target approval. It never supplies a green deployment-readiness signal. A successful metadata query alone cannot make readiness green. Supply the report to the reviewer; do not paste secrets or raw production logs.

## Safety boundary

Only `contents: read` GitHub permission, credential persistence disabled on checkout, bounded job/command timeouts, and existing secret injection. No application dependency installs, code pulls, service starts/restarts, migrations, seeds, live leads, provider sends, backup creation or persistent permissions/credentials. SSH workflows use the existing deployment trust-on-first-use host-key mechanism, emit only public fingerprints and still require owner confirmation of the intended target. Raw SSH stdout/stderr is held in runner-private temporary files, parsed/reconstructed through an allowlist and deleted on exit; raw files are never uploaded. No production action has run as part of implementation.

## Verification

Active-production and rollback evidence includes a validated HTTPS `*.vercel.app` deployment URL when present. URLs with credentials, query strings, fragments, ports, paths or other hosts are omitted. The original IDs and commits remain available independently of URL availability.

The separate manual deployment workflow preserves `.git` and verifies the exact commit's mapped GitHub author using a scoped read-only GitHub API call before installing the CLI or deploying. The required author is `DiarchGroup`, the confirmed Vercel-linked identity. Neither the account opening a PR nor the account clicking merge establishes the resulting commit's author. An authorized operator must produce a genuine release commit as DiarchGroup and verify that GitHub maps that exact commit's author to DiarchGroup before deploying. Do not rewrite another account's author metadata. Failed/unmapped/mismatched author checks stop deployment. Git deployment and production readiness remain separately gated.

`node --test scripts/production-preflight.checks.mjs` runs entirely locally with mocked SSH, database/provider fixtures and canary secret/customer text. It checks fail-closed readiness, metadata-only calls, error redaction, and workflow guards. Standard automatic CI also runs these tests without production secrets. Existing application CI remains enabled. Production authentication, topology, backup recovery, schema and deployment identity remain unverified until the manual inspection actually runs.

Automatic deployment follows the separate [deployment runbook](deployment.md). This optional diagnostic remains read-only.
