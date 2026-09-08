import { describe, expect, it, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

import { PATCH } from "./route";

describe("PATCH /api/v1/auth/me/preferences", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mocks.cookies.mockResolvedValue({
      toString: () => "wos_session=test-cookie-123",
    });
  });

  it("returns 400 Bad Request if request body is not JSON or skipLandingPage is not boolean", async () => {
    const req = new Request("http://localhost/api/v1/auth/me/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skipLandingPage: "true" }), // string instead of boolean
    });

    const res = await PATCH(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("skipLandingPage must be a boolean");
  });

  it("returns 400 Bad Request if request body is missing skipLandingPage", async () => {
    const req = new Request("http://localhost/api/v1/auth/me/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ foo: "bar" }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(400);
  });

  it("forwards valid boolean payload to backend API with cookies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, skipLandingPage: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new Request("http://localhost/api/v1/auth/me/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skipLandingPage: true }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.skipLandingPage).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
