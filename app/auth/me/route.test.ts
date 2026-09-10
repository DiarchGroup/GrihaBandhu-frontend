import { describe, expect, it, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  getAuthenticatedUser: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

vi.mock("@/lib/server/auth", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));

import { GET } from "./route";

describe("GET /auth/me", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 401 Unauthorized if no session cookie exists", async () => {
    mocks.cookies.mockResolvedValue({
      has: () => false,
      get: () => undefined,
      toString: () => "",
    });

    const res = await GET();
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 401 if getAuthenticatedUser returns null (expired session)", async () => {
    mocks.cookies.mockResolvedValue({
      has: (name: string) => name === "wos_session",
      get: () => ({ value: "sess-123" }),
      toString: () => "wos_session=sess-123",
    });
    mocks.getAuthenticatedUser.mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns user object with skipLandingPage boolean (default false for first-time user)", async () => {
    mocks.cookies.mockResolvedValue({
      has: (name: string) => name === "wos_session",
      get: () => undefined,
      toString: () => "wos_session=sess-123",
    });
    mocks.getAuthenticatedUser.mockResolvedValue({
      id: "usr-1",
      name: "Test User",
      email: "test@example.com",
      phone: null,
      project_id: "prj-1",
      skipLandingPage: false,
    });

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe("usr-1");
    expect(typeof body.skipLandingPage).toBe("boolean");
    expect(body.skipLandingPage).toBe(false);
  });

  it("returns skipLandingPage: true if user preference is true", async () => {
    mocks.cookies.mockResolvedValue({
      has: (name: string) => name === "wos_session",
      get: (name: string) => (name === "pref_skip_landing" ? { value: "true" } : undefined),
      toString: () => "wos_session=sess-123; pref_skip_landing=true",
    });
    mocks.getAuthenticatedUser.mockResolvedValue({
      id: "usr-1",
      name: "Test User",
      email: "test@example.com",
      phone: null,
      project_id: "prj-1",
      skipLandingPage: true,
    });

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.skipLandingPage).toBe(true);
  });
});
