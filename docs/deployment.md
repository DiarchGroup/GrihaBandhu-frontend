# Automatic production deployment

Pushes to `main` and manual main-branch runs invoke `deploy.yml`. The reusable
CI workflow must pass on the same commit first. Non-main manual runs cannot
publish production. Active releases are not cancelled by newer pushes.

The existing Vercel team/project/token secrets select `griha-bandhu-frontend`.
Git metadata removal is retained because Vercel's account-seat restriction otherwise
blocks the existing CLI deployment. The exact commit/ref/run remain custom metadata.
Automatic Vercel Git deployments stay disabled so Actions is the single release path.

1. Build a production deployment with `vercel deploy --prod --skip-domain`, using
   Vercel's existing production environment values. Live domains remain unchanged.
2. Validate the returned HTTPS Vercel deployment URL.
3. Use `vercel curl` to check the staged backend proxy's HTTP result and JSON
   `status: ok`, then the staged homepage. Requests use bounded retries and timeouts.
   Vercel CLI supplies its standard deployment-protection bypass for staged checks.
4. Only after both checks pass, promote that same production build to live domains.
5. Require successful public homepage and backend health responses. Any failure
   fails the Actions job; a failed staged check never reaches promotion.

The previous production deployment stays available in Vercel for deliberate
rollback with `vercel rollback <previous-production-url>`. Failed post-promotion
checks do not automatically roll back; inspect the failed step and deliberately
restore the prior deployment if needed. No backup files, secret values or database
access belong in the frontend pipeline. Database backup and migration checks run
in the [backend deployment](https://github.com/DiarchGroup/GrihaBandhu-backend/blob/main/docs/deployment.md).

Repositories deploy independently. Ship backend migrations before a frontend
feature that requires them; a healthy proxy proves reachability, not feature/schema
compatibility. CRM forwarding retains its existing disabled-by-default configuration.
GHCR container publication remains manual because it is not the live Vercel path.
