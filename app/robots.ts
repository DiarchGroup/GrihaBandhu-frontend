import type { MetadataRoute } from "next";

const BASE_URL = "https://www.grihabandhu.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Portal is auth-gated app content, not for indexing.
      disallow: ["/dashboard", "/analytics", "/boq", "/contractors", "/designs", "/inspections", "/live-monitor", "/materials", "/payments", "/pricing", "/schedule", "/settings", "/team", "/ai-planner", "/login", "/signup"],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
