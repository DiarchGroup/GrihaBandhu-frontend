import type { MetadataRoute } from "next";

const BASE_URL = "https://www.grihabandhu.com";

// ponytail: static list of public marketing routes. Add entries here when new
// public pages ship (blog, city pages). Portal/auth routes stay out — not indexable.
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/contact", "/franchise"];
  return routes.map((path) => ({
    url: `${BASE_URL}${path}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.8,
  }));
}
