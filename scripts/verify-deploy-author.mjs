import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function verifyDeployAuthor(env = process.env, request = fetch) {
  try {
    if (env.GITHUB_REPOSITORY !== 'DiarchGroup/GrihaBandhu-frontend' || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA || '') || !env.GITHUB_TOKEN) return false;
    const response = await request('https://api.github.com/repos/DiarchGroup/GrihaBandhu-frontend/commits/' + env.GITHUB_SHA, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) return false;
    const commit = await response.json();
    return commit?.sha === env.GITHUB_SHA && commit?.author?.login === 'DiarchGroup';
  } catch { return false; }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const verified = await verifyDeployAuthor();
  if (!verified) console.error('::error::Release commit must be genuinely authored by the Vercel-linked DiarchGroup GitHub account. The account clicking merge alone does not establish commit authorship. Verify the resulting release commit author before deploying.');
  process.exitCode = verified ? 0 : 1;
}
