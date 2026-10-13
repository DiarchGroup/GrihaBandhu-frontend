import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("react", () => ({ cache: (fn: unknown) => fn }));

const backendGet = vi.fn();
vi.mock("./backend", () => ({ backendGet: (path: string) => backendGet(path) }));

const platformAdmin = vi.fn();
vi.mock("./platform-admin", () => ({ isPlatformAdmin: () => platformAdmin() }));

const { resolveOrgName } = await import("./org-name");

const ORG_ID = "org_6f2e8f54";

describe("resolveOrgName", () => {
  beforeEach(() => {
    backendGet.mockReset();
    platformAdmin.mockReset();
  });

  it("uses /organizations/me when it resolves, for any caller", async () => {
    platformAdmin.mockResolvedValue(false);
    backendGet.mockResolvedValue({ data: { id: ORG_ID, name: "Acme Builders" } });

    expect(await resolveOrgName(ORG_ID)).toBe("Acme Builders");
    expect(backendGet).toHaveBeenCalledWith("/api/v1/organizations/me");
  });

  // The 403 this change exists to prevent.
  it("never calls the org list for a non-platform-admin", async () => {
    platformAdmin.mockResolvedValue(false);
    backendGet.mockRejectedValue(new Error("403"));

    const name = await resolveOrgName(ORG_ID);

    expect(backendGet).not.toHaveBeenCalledWith("/api/v1/organizations");
    // Falls back to the derived label rather than a failed request.
    expect(name).toContain("Org");
  });

  it("still falls back to the org list for the platform admin", async () => {
    platformAdmin.mockResolvedValue(true);
    backendGet.mockImplementation(async (path: string) => {
      if (path === "/api/v1/organizations/me") throw new Error("no org");
      return { data: [{ id: ORG_ID, name: "Acme Builders" }] };
    });

    expect(await resolveOrgName(ORG_ID)).toBe("Acme Builders");
    expect(backendGet).toHaveBeenCalledWith("/api/v1/organizations");
  });

  it("returns a dash with no organization id, calling nothing", async () => {
    expect(await resolveOrgName(undefined)).toBe("-");
    expect(backendGet).not.toHaveBeenCalled();
  });
});
