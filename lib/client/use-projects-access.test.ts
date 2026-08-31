import { describe, it, expect, vi, beforeEach } from "vitest";

const fetchMock = vi.fn();
vi.mock("@/lib/projects", () => ({
  fetchWithSessionRetry: (...args: unknown[]) => fetchMock(...args),
}));

import { fetchProjectsAccess } from "./use-projects-access";

const ok = (permissions: string[]) => ({ ok: true, json: async () => ({ permissions }) });

describe("fetchProjectsAccess", () => {
  beforeEach(() => fetchMock.mockReset());

  it("maps each project id to that project's own permissions", async () => {
    fetchMock.mockImplementation(async (url?: string) =>
      url?.includes("p1") ? ok(["project:view", "project:edit"]) : ok(["project:view"])
    );

    const map = await fetchProjectsAccess(["p1", "p2"]);

    expect(map.p1.permissions).toEqual(["project:view", "project:edit"]);
    expect(map.p2.permissions).toEqual(["project:view"]);
  });

  it("calls /me once per project", async () => {
    fetchMock.mockResolvedValue(ok(["project:view"]));

    await fetchProjectsAccess(["a", "b", "c"]);

    expect(fetchMock.mock.calls.filter((c) => c[0]).map((c) => c[0])).toEqual([
      "/api/projects/a/me",
      "/api/projects/b/me",
      "/api/projects/c/me",
    ]);
  });

  it("omits a project whose /me is refused, so the row gates closed", async () => {
    fetchMock.mockImplementation(async (url?: string) =>
      url?.includes("p1") ? ok(["project:view"]) : { ok: false, status: 403, json: async () => ({}) }
    );

    const map = await fetchProjectsAccess(["p1", "p2"]);

    expect(map.p1).toBeDefined();
    expect(map.p2).toBeUndefined();
  });

  it("omits a project whose /me throws, rather than rejecting the whole batch", async () => {
    fetchMock.mockImplementation(async (url?: string) => {
      if (url?.includes("p2")) throw new Error("network");
      return ok(["project:view"]);
    });

    const map = await fetchProjectsAccess(["p1", "p2"]);

    expect(map.p1.permissions).toEqual(["project:view"]);
    expect(map.p2).toBeUndefined();
  });

  it("encodes ids into the path", async () => {
    fetchMock.mockResolvedValue(ok([]));

    await fetchProjectsAccess(["project_6f2e/8f54"]);

    expect(fetchMock.mock.calls.find((c) => c[0])?.[0]).toBe(
      "/api/projects/project_6f2e%2F8f54/me"
    );
  });

  it("no projects → no calls", async () => {
    expect(await fetchProjectsAccess([])).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
