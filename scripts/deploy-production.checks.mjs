import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

for (const failure of ['', 'deploy', 'backend', 'homepage', 'promote', 'live', 'invalid-url', 'invalid-health']) {
  test(`production release ${failure || 'success'} preserves promotion gates`, () => {
    const root = mkdtempSync(join(tmpdir(), 'frontend-deploy-'));
    try {
      const executable = join(root, 'vercel');
      writeFileSync(executable, `#!/bin/bash
set -eu
printf '%s\\n' "$*" >> "$CAPTURE"
case "$1" in
  deploy)
    [[ "$FAILURE" != deploy ]] || exit 1
    if [[ "$FAILURE" == invalid-url ]]; then echo 'https://attacker.invalid'; else echo 'https://fixture.vercel.app'; fi ;;
  curl)
    if [[ "$2" == /api/v1/health ]]; then
      [[ "$FAILURE" != backend ]] || exit 1
      if [[ "$FAILURE" == invalid-health ]]; then echo '{"status":"error"}'; else echo '{"status":"ok"}'; fi
    else [[ "$FAILURE" != homepage ]] || exit 1; fi ;;
  promote) [[ "$FAILURE" != promote ]] || exit 1 ;;
esac
`);
      const curl = join(root, 'curl');
      writeFileSync(curl, `#!/bin/bash
printf 'live-check\\n' >> "$CAPTURE"
[[ "$FAILURE" != live ]] || exit 1
printf '{"status":"ok"}'
`);
      chmodSync(executable, 0o700); chmodSync(curl, 0o700);
      const capture = join(root, 'calls');
      const result = spawnSync('bash', ['scripts/deploy-production.sh'], { encoding: 'utf8', env: { ...process.env, PATH: root + ':' + process.env.PATH, FAILURE: failure, CAPTURE: capture, GITHUB_SHA: 'a'.repeat(40), GITHUB_REF_NAME: 'main', GITHUB_RUN_ID: '123', GITHUB_STEP_SUMMARY: join(root, 'summary') } });
      assert.equal(result.status, failure ? 1 : 0, result.stderr);
      const calls = readFileSync(capture, 'utf8');
      assert.match(calls, /deploy --prod --skip-domain/);
      if (['deploy', 'backend', 'homepage', 'invalid-url', 'invalid-health'].includes(failure)) assert.doesNotMatch(calls, /promote|live-check/);
      if (!failure) assert.ok(calls.indexOf('promote') > calls.indexOf('curl / --deployment'));
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
}

test('main releases wait for CI and cannot cancel an active promotion', () => {
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  assert.match(workflow, /push:\n\s+branches: \[main\]/);
  assert.match(workflow, /needs: validate/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.match(workflow, /github.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /bash scripts\/deploy-production.sh/);
});
