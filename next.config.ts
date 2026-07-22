import type { NextConfig } from "next";

const BACKEND_ORIGIN =
  process.env.BACKEND_ORIGIN ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://18.61.148.28:3000";

const nextConfig: NextConfig = {
  output: "standalone",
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
