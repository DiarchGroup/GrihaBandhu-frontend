import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), admin: vi.fn(), read: vi.fn(), write: vi.fn() }));
vi.mock("./auth", () => ({ getAuthenticatedUser: mocks.user }));
vi.mock("./platform-admin", () => ({ isPlatformAdmin: mocks.admin }));
vi.mock("./project-access", () => ({ backendFetch: mocks.read, backendWrite: mocks.write }));
import { readIntake, syncIntake } from "./intake";

describe("platform-admin intake BFF boundary", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({ id: "admin" }); mocks.admin.mockResolvedValue(true); });
  it("blocks anonymous and tenant users before any backend reads or writes", async () => {
    mocks.user.mockResolvedValue(null);
    expect((await readIntake("/api/v1/contact")).status).toBe(401);
    mocks.user.mockResolvedValue({ id: "tenant-admin" }); mocks.admin.mockResolvedValue(false);
    expect((await syncIntake("foreign")).status).toBe(403);
    expect(mocks.read).not.toHaveBeenCalled(); expect(mocks.write).not.toHaveBeenCalled();
  });
  it("preserves backend access denials instead of inventing a queue", async () => {
    mocks.read.mockResolvedValue({ ok: false, failure: "forbidden", status: 403 });
    expect((await readIntake("/api/v1/contact")).status).toBe(403);
  });
  it("sends only the selected reference to the explicit sync endpoint", async () => {
    mocks.write.mockResolvedValue({ ok: true, status: 201, data: { status: "synced", leadId: "a".repeat(24) } });
    expect((await syncIntake("contact/foreign")).status).toBe(201);
    expect(mocks.write).toHaveBeenCalledWith("/api/v1/contact/contact%2Fforeign/crm-sync", { method: "POST", body: {} });
  });
  it("preserves disabled or unconfirmed sync errors", async () => {
    mocks.write.mockResolvedValue({ ok: false, status: 503, message: "CRM handoff disabled" });
    const result = await syncIntake("contact_fixture");
    expect(result.status).toBe(503); expect(await result.json()).toEqual({ error: "CRM handoff disabled" });
  });
});
