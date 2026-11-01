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
      has: (name: string) => name === "wos_session",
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

  it("returns 401 Unauthorized if no session cookie exists", async () => {
    mocks.cookies.mockResolvedValue({
      has: () => false,
      toString: () => "",
    });

    const req = new Request("http://localhost/api/v1/auth/me/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skipLandingPage: true }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(401);
  });

  it("forwards valid boolean payload to backend API with cookies and ignores attempt to specify another userId", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, skipLandingPage: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new Request("http://localhost/api/v1/auth/me/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        skipLandingPage: true,
        userId: "another-user-id",
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.skipLandingPage).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();

    // Verify forwarded payload only contains skipLandingPage and not another userId
    const forwardedBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(forwardedBody).toEqual({ skipLandingPage: true });
    expect(forwardedBody.userId).toBeUndefined();
  });
  it.each([404, 503])(
    "preserves upstream %s failure without writing a success cookie",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValue(
            new Response(JSON.stringify({ message: "Unavailable" }), {
              status,
            }),
          ),
      );
      const response = await PATCH(
        new Request("http://localhost/api/v1/auth/me/preferences", {
          method: "PATCH",
          body: JSON.stringify({ skipLandingPage: true }),
        }),
      );
      expect(response.status).toBe(status);
      expect(response.headers.get("set-cookie")).toBeNull();
    },
  );
  it("rejects network failure and malformed confirmation instead of inventing saved preferences", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetcher);
    const request = () =>
      new Request("http://localhost/api/v1/auth/me/preferences", {
        method: "PATCH",
        body: JSON.stringify({ skipLandingPage: true }),
      });
    expect((await PATCH(request())).status).toBe(503);
    expect((await PATCH(request())).status).toBe(502);
  });
});
