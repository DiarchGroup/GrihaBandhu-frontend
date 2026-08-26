import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("react", () => ({ cache: (fn: unknown) => fn }));

const backendGet = vi.fn();
vi.mock("./backend", () => ({ backendGet: (path: string) => backendGet(path) }));

const platformAdmin = vi.fn();
vi.mock("./platform-admin", () => ({ isPlatformAdmin: () => platformAdmin() }));

const { fetchOrganizationsWithCounts } = await import("./organizations");

const ORGS = { data: [{ id: "org_1", name: "Acme" }, { id: "org_2", name: "Builders" }] };

describe("fetchOrganizationsWithCounts", () => {
  beforeEach(() => {
    backendGet.mockReset();
    platformAdmin.mockReset();
  });

  it("attaches per-org project and in-progress counts", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockImplementation(async (path: string) => {
      if (path === "/api/v1/organizations") return ORGS;
      if (path === "/api/v1/organizations/org_1/projects") {
        return { data: [{ status: "In Progress" }, { status: "Completed" }] };
      }
      return { data: [{ status: "in progress" }] };
    });

    const result = await fetchOrganizationsWithCounts();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.organizations[0]).toMatchObject({ id: "org_1", projectCount: 2, inProgressCount: 1 });
    expect(result.organizations[1]).toMatchObject({ id: "org_2", projectCount: 1, inProgressCount: 1 });
  });

  // A dash in the table, never a misleading zero.
  it("leaves counts undefined when one org's projects call fails", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockImplementation(async (path: string) => {
      if (path === "/api/v1/organizations") return ORGS;
      if (path === "/api/v1/organizations/org_2/projects") throw new Error("500");
      return { data: [{ status: "In Progress" }] };
    });

    const result = await fetchOrganizationsWithCounts();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.organizations[0].projectCount).toBe(1);
    expect(result.organizations[1].projectCount).toBeUndefined();
  });

  it("does not fetch any counts for a non-platform-admin", async () => {
    platformAdmin.mockResolvedValue(false);

    expect(await fetchOrganizationsWithCounts()).toEqual({ ok: false, reason: "forbidden" });
    expect(backendGet).not.toHaveBeenCalled();
  });
});
