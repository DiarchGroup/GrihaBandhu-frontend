#!/usr/bin/env bash
set -euo pipefail

# Vercel builds with its production secrets; leave live domains on the old build.
url=$(vercel deploy --prod --skip-domain --yes \
  --meta "commit=$GITHUB_SHA" --meta "ref=$GITHUB_REF_NAME" --meta "run=$GITHUB_RUN_ID")
DEPLOYMENT_URL="$url" node --input-type=module -e '
  const url = new URL(process.env.DEPLOYMENT_URL);
  if (url.protocol !== "https:" || url.origin !== process.env.DEPLOYMENT_URL || !url.hostname.endsWith(".vercel.app")) process.exit(1);
'

# A failed backend or staged app must never reach promotion.
vercel curl /api/v1/health --deployment "$url" -- --fail --silent --show-error \
  --retry 5 --retry-all-errors --retry-delay 2 --max-time 10 | node --input-type=module -e '
    let s = ""; process.stdin.on("data", d => s += d).on("end", () => {
      if (JSON.parse(s).status !== "ok") process.exit(1);
    });'
vercel curl / --deployment "$url" -- --fail --silent --show-error --location \
  --max-redirs 3 --retry 5 --retry-all-errors --retry-delay 2 --max-time 10 --output /dev/null
vercel promote "$url" --yes
curl --fail --silent --show-error --retry 5 --retry-all-errors --retry-delay 2 --max-time 10 \
  https://www.grihabandhu.com/api/v1/health | node --input-type=module -e '
    let s = ""; process.stdin.on("data", d => s += d).on("end", () => {
      if (JSON.parse(s).status !== "ok") process.exit(1);
    });'
curl --fail --silent --show-error --location --max-redirs 3 --max-time 10 \
  https://www.grihabandhu.com --output /dev/null
printf 'Deployed production: %s\n' "$url" >> "$GITHUB_STEP_SUMMARY"
