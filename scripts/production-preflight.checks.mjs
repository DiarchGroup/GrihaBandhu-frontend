import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { collect, commit, deploymentUrl, getMetadata, summarize } from './production-preflight.mjs';
import { verifyDeployAuthor } from './verify-deploy-author.mjs';

const secret = 'PRIVATE_CUSTOMER_SECRET_CANARY';
const env = { VERCEL_TOKEN: secret, VERCEL_PROJECT_ID: 'prj_fixture', VERCEL_ORG_ID: 'team_fixture' };
const configuration = { projectId: env.VERCEL_PROJECT_ID, orgId: env.VERCEL_ORG_ID };
const project = () => ({ id: configuration.projectId, accountId: configuration.orgId, name: 'griha-bandhu-frontend', rootDirectory: null, env: [{ value: secret }], targets: { production: { id: 'dpl_current', readyState: 'READY', meta: { commit: 'a'.repeat(40), secret } } } });
const deployments = () => ({ deployments: [{ uid: 'dpl_old', projectId: configuration.projectId, target: 'production', state: 'READY', meta: { commit: 'b'.repeat(40), secret } }] });
const response = (value) => ({ ok: true, async text() { return JSON.stringify(value); } });

test('deployment URLs expose only HTTPS Vercel deployment hosts without userinfo, tokens or paths', () => {
  assert.equal(deploymentUrl('fixture.vercel.app'), 'https://fixture.vercel.app');
  assert.equal(deploymentUrl('https://fixture.vercel.app/'), 'https://fixture.vercel.app');
  for (const value of ['https://u:p@fixture.vercel.app/', 'https://fixture.vercel.app/?token=' + secret, 'https://fixture.vercel.app/private', 'https://evil.invalid', 'http://fixture.vercel.app']) assert.equal(deploymentUrl(value), null);
  const data = project();
  data.targets.production.url = 'production-fixture.vercel.app';
  const old = deployments(); old.deployments[0].url = 'rollback-fixture.vercel.app';
  const report = summarize(data, old, configuration);
  assert.equal(report.activeProduction.url, 'https://production-fixture.vercel.app');
  assert.equal(report.rollbackCandidate.url, 'https://rollback-fixture.vercel.app');
});

test('deployment author guard accepts only the user-confirmed linked GitHub identity for the exact commit', async () => {
  const input = { GITHUB_REPOSITORY: 'DiarchGroup/GrihaBandhu-frontend', GITHUB_SHA: 'a'.repeat(40), GITHUB_TOKEN: secret };
  for (const login of ['DiarchGroup', 'Shrey327', null]) {
    const result = await verifyDeployAuthor(input, async (url, options) => {
      assert.equal(url, 'https://api.github.com/repos/DiarchGroup/GrihaBandhu-frontend/commits/' + input.GITHUB_SHA);
      assert.equal(options.method, 'GET'); assert.equal(options.redirect, 'error');
      return { ok: true, async json() { return { sha: input.GITHUB_SHA, author: { login } }; } };
    });
    assert.equal(result, login === 'DiarchGroup');
  }
  assert.equal(await verifyDeployAuthor({}, () => { throw new Error('must not fetch'); }), false);
  assert.equal(await verifyDeployAuthor(input, async () => { throw new Error(secret); }), false);
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  assert.doesNotMatch(workflow, /rm -rf \.git|Remove Git metadata/);
  const authorGuard = workflow.search(/^\s*run: node scripts\/verify-deploy-author\.mjs$/m);
  const release = workflow.search(/^\s*run: bash scripts\/deploy-production\.sh$/m);
  assert.ok(authorGuard >= 0, 'deployment author verification step must exist');
  assert.ok(release >= 0, 'protected production release step must exist');
  assert.ok(authorGuard < release, 'verify the commit author before running the release script');
  const releaseScript = readFileSync('scripts/deploy-production.sh', 'utf8');
  assert.match(releaseScript, /set -euo pipefail/);
  assert.match(releaseScript, /vercel deploy --prod --skip-domain --yes/);
  assert.doesNotMatch(releaseScript, /rm -rf \.git|Remove Git metadata/);
});

test('uses existing configured identity with only scoped GETs, bounded timeout and redirects refused', async () => {
  const requests = [];
  const report = await collect(env, async (url, options) => {
    requests.push(url);
    assert.equal(url.origin, 'https://api.vercel.com');
    assert.equal(url.searchParams.get('teamId'), 'team_fixture');
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal);
    assert.equal(options.headers.Authorization, 'Bearer ' + secret);
    assert.equal(options.body, undefined);
    if (url.pathname.startsWith('/v9/projects/')) return response(project());
    assert.equal(url.pathname, '/v7/deployments');
    assert.equal(url.searchParams.get('projectId'), 'prj_fixture');
    assert.equal(url.searchParams.get('target'), 'production');
    assert.equal(url.searchParams.get('rollbackCandidate'), 'true');
    return response(deployments());
  });
  assert.equal(requests.length, 2);
  assert.equal(report.activeProduction.commit, 'a'.repeat(40));
  assert.equal(report.rollbackCandidate.commit, 'b'.repeat(40));
  assert.equal(report.deploymentReady, false);
  assert.ok(report.blockers.includes('backend_migration_readiness_unverified'));
  assert.ok(!JSON.stringify(report).includes(secret));
  assert.ok(!JSON.stringify(report).includes(env.VERCEL_ORG_ID));
});

test('refuses env, alias, external and other unapproved resource/parameter paths before fetching', async () => {
  const never = () => { throw new Error('must not fetch'); };
  for (const path of ['/v9/projects/prj_fixture/env', '/v4/aliases', 'https://attacker.invalid', '/v13/deployments/dpl_fixture']) await assert.rejects(getMetadata(path, {}, secret, never), /resource_denied/);
  await assert.rejects(getMetadata('/v7/deployments', { decrypt: 'true' }, secret, never), /parameter_denied/);
});

test('missing configuration makes no network request and API failures never echo secrets/body/errors', async () => {
  let called = false;
  const missing = await collect({}, () => { called = true; });
  assert.equal(called, false);
  assert.equal(missing.deploymentReady, false);
  for (const request of [async () => { throw new Error(secret); }, async () => ({ ok: false, async text() { throw new Error(secret); } }), async () => ({ ok: true, async text() { return secret; } })]) {
    const report = await collect(env, request);
    assert.deepEqual(report.blockers, ['metadata_unavailable']);
    assert.ok(!JSON.stringify(report).includes(secret));
  }
});

test('foreign project/account stops before rollback query and remains blocked', async () => {
  let count = 0;
  const report = await collect(env, async () => { count++; return response({ ...project(), accountId: 'team_foreign' }); });
  assert.equal(count, 1);
  assert.equal(report.project.identityMatches, false);
  assert.ok(report.blockers.includes('project_identity_mismatch'));
  assert.equal(report.rollbackCandidate, null);
});

test('wrong root/name, conflicting commit and foreign/nonready rollback candidates cannot prove readiness', () => {
  const report = summarize({ ...project(), name: 'different', rootDirectory: 'unexpected/root', targets: { production: { id: 'dpl_current', readyState: 'READY', meta: { commit: 'a'.repeat(40), githubCommitSha: 'c'.repeat(40) } } } }, { deployments: [{ ...deployments().deployments[0], projectId: 'prj_foreign' }] }, configuration);
  assert.equal(report.activeProduction.commit, null);
  assert.equal(report.rollbackCandidate, null);
  assert.ok(report.blockers.includes('project_root_unverified'));
  assert.ok(report.blockers.includes('project_name_mismatch'));
  assert.ok(report.blockers.includes('active_production_unverified'));
  assert.equal(commit({ meta: { commit: secret } }), null);
});

test('workflow is main/manual/repository guarded with read permissions and no install/deploy', () => {
  const workflow = readFileSync('.github/workflows/production-preflight.yml', 'utf8');
  assert.match(workflow, /on:\n  workflow_dispatch:\n/);
  assert.match(workflow, /github\.repository == 'DiarchGroup\/GrihaBandhu-frontend'/);
  assert.match(workflow, /github\.event_name == 'workflow_dispatch'.*github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /persist-credentials: false/);
  assert.doesNotMatch(workflow, /pull_request|workflow_run|\bpush:|write|npm |vercel deploy|--prod/);
});
