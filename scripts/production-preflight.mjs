import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const sha = (value) => /^[a-f0-9]{40}$/.test(value || '') ? value : null;
const identifier = (value) => typeof value === 'string' && /^[A-Za-z0-9_]+$/.test(value) && value.length <= 200;

export function deploymentUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value.startsWith('https://') ? value : 'https://' + value);
    return url.protocol === 'https:' && /^[a-z0-9-]+\.vercel\.app$/.test(url.hostname) && !url.username && !url.password && !url.port && url.pathname === '/' && !url.search && !url.hash ? url.origin : null;
  } catch { return null; }
}

export function commit(metadata) {
  const candidates = [metadata?.meta?.commit, metadata?.meta?.githubCommitSha, metadata?.gitSource?.sha].map(sha).filter(Boolean);
  return new Set(candidates).size === 1 ? candidates[0] : null;
}

export async function getMetadata(pathname, parameters, token, request = fetch) {
  // Exactly two verified GET resources. No env/secret, logs, aliases or write APIs.
  if (!/^\/v9\/projects\/[A-Za-z0-9_]+$/.test(pathname) && pathname !== '/v7/deployments') throw new Error('resource_denied');
  const allowed = pathname === '/v7/deployments' ? ['projectId', 'target', 'state', 'rollbackCandidate', 'limit', 'teamId'] : ['teamId'];
  if (Object.keys(parameters).some((key) => !allowed.includes(key))) throw new Error('parameter_denied');
  const url = new URL(pathname, 'https://api.vercel.com');
  for (const [key, value] of Object.entries(parameters)) url.searchParams.set(key, value);
  const response = await request(url, { method: 'GET', headers: { Authorization: 'Bearer ' + token }, redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('metadata_unavailable');
  const body = await response.text();
  if (body.length > 1024 * 1024) throw new Error('metadata_too_large');
  return JSON.parse(body);
}

export function summarize(project, rollbackList, configuration) {
  const identityMatches = project?.id === configuration.projectId && project?.accountId === configuration.orgId;
  const active = identityMatches ? project?.targets?.production : null;
  const nameMatches = project?.name === 'griha-bandhu-frontend';
  const root = project?.rootDirectory;
  const rootMatches = root === null || root === '' || root === '.';
  const activeId = identifier(active?.id) ? active.id : null;
  const rollback = identityMatches && Array.isArray(rollbackList?.deployments) ? rollbackList.deployments.find((deployment) => identifier(deployment?.uid) && deployment.uid !== activeId && deployment.projectId === configuration.projectId && deployment.target === 'production' && (deployment.state === 'READY' || deployment.readyState === 'READY') && commit(deployment)) : null;
  const blockers = ['backend_migration_readiness_unverified', 'target_approval_required', 'rollback_procedure_unverified'];
  if (!identityMatches) blockers.push('project_identity_mismatch');
  if (!nameMatches) blockers.push('project_name_mismatch');
  if (!rootMatches) blockers.push('project_root_unverified');
  if (!activeId || active?.readyState !== 'READY' || !commit(active)) blockers.push('active_production_unverified');
  if (!rollback) blockers.push('rollback_candidate_unverified');
  return {
    version: 1, kind: 'grihabandhu-vercel', deploymentReady: false,
    project: { identityMatches, nameMatches, rootMatches, projectIdHash: hash(configuration.projectId), orgIdHash: hash(configuration.orgId), expectedName: 'griha-bandhu-frontend', rootDirectory: typeof root === 'string' && /^[A-Za-z0-9_./-]{0,200}$/.test(root) ? root : root === null ? null : 'unverified' },
    activeProduction: { id: activeId, ready: active?.readyState === 'READY', commit: commit(active), url: deploymentUrl(active?.url) },
    rollbackCandidate: rollback ? { id: rollback.uid, commit: commit(rollback), url: deploymentUrl(rollback.url) } : null,
    blockers,
  };
}

export async function collect(env = process.env, request = fetch) {
  try {
    const configuration = { projectId: env.VERCEL_PROJECT_ID, orgId: env.VERCEL_ORG_ID };
    const token = env.VERCEL_TOKEN;
    if (!identifier(configuration.projectId) || !identifier(configuration.orgId) || typeof token !== 'string' || !token || /[\r\n]/.test(token)) throw new Error('configuration_unavailable');
    const scope = configuration.orgId.startsWith('team_') ? { teamId: configuration.orgId } : {};
    const project = await getMetadata('/v9/projects/' + configuration.projectId, scope, token, request);
    // Fail before any second request if the configured target differs from response identity.
    if (project?.id !== configuration.projectId || project?.accountId !== configuration.orgId) return summarize(project, null, configuration);
    const rollback = await getMetadata('/v7/deployments', { ...scope, projectId: configuration.projectId, target: 'production', state: 'READY', rollbackCandidate: 'true', limit: '2' }, token, request);
    return summarize(project, rollback, configuration);
  } catch {
    // Never expose raw API bodies, request URLs/headers, environment or exceptions.
    return { version: 1, kind: 'grihabandhu-vercel', deploymentReady: false, blockers: ['metadata_unavailable'] };
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await collect();
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.blockers.length ? 2 : 0;
}
