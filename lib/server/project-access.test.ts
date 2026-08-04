import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// cookies() only exists in a request scope; the module reads it before fetching.
vi.mock("next/headers", () => ({
  cookies: async () => ({ toString: () => "wos_session=abc" }),
}));

// react cache() is a no-op passthrough outside a render.
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));

const { backendFetch, fetchProjectAccess, loadProjectContext } = await import("./project-access");

function jsonResponse(status: number, body: unknown = {}, setCookie?: string) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: {
      getSetCookie: () => (setCookie ? [setCookie] : []),
      get: (name: string) =>
        name.toLowerCase() === "set-cookie" ? (setCookie ?? null) : null,
    },
  } as unknown as Response;
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("backendFetch status classification", () => {
  it.each([
    [401, "unauthenticated"],
    [403, "forbidden"],
    [404, "not-found"],
    [500, "unavailable"],
    [503, "unavailable"],
  ])("maps %i to %s", async (status, failure) => {
    fetchMock.mockResolvedValue(jsonResponse(status));
    const res = await backendFetch("/api/v1/projects/p1");
    expect(res).toMatchObject({ ok: false, failure, status });
  });

  it("returns unavailable when the request throws", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    const res = await backendFetch("/api/v1/projects/p1");
    expect(res).toMatchObject({ ok: false, failure: "unavailable" });
  });

  it("unwraps a { data } envelope on success", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { data: { id: "p1" } }));
    const res = await backendFetch<{ id: string }>("/api/v1/projects/p1");
    expect(res).toEqual({ ok: true, data: { id: "p1" } });
  });
});

// The backend rotates wos_session on nearly every call. Sending a superseded
// cookie yields "Missing session" (401), which previously surfaced as a bogus
// "no access to this project" screen for a fully-permissioned member.
describe("session rotation", () => {
  it("retries once with the rotated cookie when a 401 carries one", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(401, { message: "Missing session" }, "wos_session=fresh; Path=/; HttpOnly")
      )
      .mockResolvedValueOnce(jsonResponse(200, { permissions: ["project:view"] }));

    const res = await backendFetch("/api/v1/projects/p1/me");

    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // The retry must carry the rotated value, not the stale snapshot.
    expect(fetchMock.mock.calls[1][1].headers.cookie).toContain("wos_session=fresh");
  });

  it("does not retry when the 401 carries no rotated cookie", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { message: "Missing session" }));

    const res = await backendFetch("/api/v1/projects/p1/me");

    expect(res).toMatchObject({ ok: false, failure: "unauthenticated" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("treats a cleared cookie as a real logout, not a rotation", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}, "wos_session=; Path=/; Max-Age=0"));

    const res = await backendFetch("/api/v1/projects/p1/me");

    expect(res).toMatchObject({ ok: false, failure: "unauthenticated" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("still fails when the retry is also rejected", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, {}, "wos_session=fresh; Path=/"))
      .mockResolvedValueOnce(jsonResponse(401, {}));

    const res = await backendFetch("/api/v1/projects/p1/me");

    expect(res).toMatchObject({ ok: false, failure: "unauthenticated" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("fetchProjectAccess", () => {
  it("parses permissions from /me", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        identity: { platformAdmin: false, organizationId: "org_1", orgRoles: ["member"] },
        project: { roles: [{ id: "r1", name: "Contractor" }] },
        permissions: ["project:view", "boq:view"],
      })
    );

    const res = await fetchProjectAccess("p1");
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.permissions).toEqual(["project:view", "boq:view"]);
  });

  it("encodes the project id into the path", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { permissions: [] }));
    await fetchProjectAccess("proj/../secret");
    expect(String(fetchMock.mock.calls[0][0])).toContain("proj%2F..%2Fsecret/me");
  });
});

describe("loadProjectContext", () => {
  it("propagates a 403 on the project itself as forbidden", async () => {
    fetchMock.mockResolvedValue(jsonResponse(403));
    const res = await loadProjectContext("p1");
    expect(res).toMatchObject({ ok: false, failure: "forbidden" });
  });

  it("propagates a 404 on the project itself as not-found", async () => {
    fetchMock.mockResolvedValue(jsonResponse(404));
    const res = await loadProjectContext("p1");
    expect(res).toMatchObject({ ok: false, failure: "not-found" });
  });

  it("treats an empty projectId as not-found without calling the backend", async () => {
    const res = await loadProjectContext("");
    expect(res).toMatchObject({ ok: false, failure: "not-found" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed with no permissions when detail loads but /me 403s", async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        String(url).endsWith("/me")
          ? jsonResponse(403)
          : jsonResponse(200, { id: "p1", name: "Villa" })
      )
    );

    const res = await loadProjectContext("p1");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.access.permissions).toEqual([]);
      expect(res.data.project).toMatchObject({ id: "p1" });
    }
  });

  it("surfaces a 401 from /me as unauthenticated", async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        String(url).endsWith("/me") ? jsonResponse(401) : jsonResponse(200, { id: "p1" })
      )
    );

    const res = await loadProjectContext("p1");
    expect(res).toMatchObject({ ok: false, failure: "unauthenticated" });
  });

  it("returns detail and permissions together on success", async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        String(url).endsWith("/me")
          ? jsonResponse(200, { permissions: ["dashboard:view"] })
          : jsonResponse(200, { id: "p1", name: "Villa Ranchi" })
      )
    );

    const res = await loadProjectContext("p1");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.projectId).toBe("p1");
      expect(res.data.access.permissions).toEqual(["dashboard:view"]);
      expect(res.data.project).toMatchObject({ name: "Villa Ranchi" });
    }
  });
});
