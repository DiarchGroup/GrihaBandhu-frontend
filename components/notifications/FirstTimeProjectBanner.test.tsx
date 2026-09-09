import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import FirstTimeProjectBanner from "./FirstTimeProjectBanner";

vi.mock("@/lib/me", () => ({
  fetchCurrentUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("FirstTimeProjectBanner", () => {
  it("initializes without throwing on server-side rendering", () => {
    const html = renderToStaticMarkup(
      <FirstTimeProjectBanner currentProjectId="p-123" projectName="Patna Villa" />
    );
    // On server render, visible is initially false to avoid SSR hydration mismatches
    expect(html).toBe("");
  });
});
