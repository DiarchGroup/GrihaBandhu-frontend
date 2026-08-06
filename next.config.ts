import type { NextConfig } from "next";

// Falls back to the local backend default (see .env.example), NOT to a real
// deployed host. A baked-in remote IP means a production build with the env var
// missing silently proxies to whatever box that IP is — the failure has to be
// loud (connection refused) rather than working against the wrong backend.
const BACKEND_ORIGIN =
  process.env.BACKEND_ORIGIN ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:3000";

const nextConfig: NextConfig = {
  // `standalone` exists for the Docker image, which copies .next/standalone.
  // Vercel packages the build itself and, since Next 16.3.0, its post-build step
  // fails on a standalone build looking for .next/next-server.js.nft.json, so the
  // deploy has to opt out. VERCEL is set on every Vercel build.
  output: process.env.VERCEL ? undefined : "standalone",
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/api/v1/:path*",
          destination: `${BACKEND_ORIGIN}/api/v1/:path*`,
        },
        {
          source: "/callback",
          destination: `${BACKEND_ORIGIN}/callback`,
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
