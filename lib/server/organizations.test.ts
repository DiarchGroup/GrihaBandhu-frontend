import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("react", () => ({ cache: (fn: unknown) => fn }));

const backendGet = vi.fn();
vi.mock("./backend", () => ({ backendGet: (path: string) => backendGet(path) }));

const platformAdmin = vi.fn();
vi.mock("./platform-admin", () => ({ isPlatformAdmin: () => platformAdmin() }));

const { fetchAllOrganizations } = await import("./organizations");

describe("fetchAllOrganizations", () => {
  beforeEach(() => {
    backendGet.mockReset();
    platformAdmin.mockReset();
  });

  // The whole point of the gate: no request is even attempted.
  it("refuses without calling the endpoint for a non-platform-admin", async () => {
    platformAdmin.mockResolvedValue(false);

    expect(await fetchAllOrganizations()).toEqual({ ok: false, reason: "forbidden" });
    expect(backendGet).not.toHaveBeenCalled();
  });

  it("calls GET /api/v1/organizations for a platform admin", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockResolvedValue({ data: [{ id: "org_1", name: "Acme" }] });

    const result = await fetchAllOrganizations();

    expect(backendGet).toHaveBeenCalledWith("/api/v1/organizations");
    expect(result).toEqual({ ok: true, organizations: [{ id: "org_1", name: "Acme", createdAt: undefined }] });
  });

  it("accepts a bare array and the snake_case name field", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockResolvedValue([
      { organization_id: "org_2", organization_name: "Builders Ltd", created_at: "2026-01-15T00:00:00Z" },
    ]);

    const result = await fetchAllOrganizations();

    expect(result).toEqual({
      ok: true,
      organizations: [{ id: "org_2", name: "Builders Ltd", createdAt: "2026-01-15T00:00:00Z" }],
    });
  });

  it("drops rows with no id and falls back to the id when unnamed", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockResolvedValue({ data: [{ name: "No Id" }, { id: "org_3" }] });

    const result = await fetchAllOrganizations();

    expect(result).toEqual({ ok: true, organizations: [{ id: "org_3", name: "org_3", createdAt: undefined }] });
  });

  it("reports unavailable when the backend throws", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockRejectedValue(new Error("boom"));

    expect(await fetchAllOrganizations()).toEqual({ ok: false, reason: "unavailable" });
  });

  it("returns an empty list, not a failure, when the platform has no orgs", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockResolvedValue({ data: [] });

    expect(await fetchAllOrganizations()).toEqual({ ok: true, organizations: [] });
  });
});
