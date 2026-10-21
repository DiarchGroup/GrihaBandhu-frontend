import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_PROJECT_ACCESS, PERMISSIONS } from "@/lib/permissions";

const mocks = vi.hoisted(() => ({ access: vi.fn(), read: vi.fn(), write: vi.fn() }));
vi.mock("@/lib/server/project-access", () => ({
  fetchProjectAccess: mocks.access,
  backendFetch: mocks.read,
  backendWrite: mocks.write,
}));
import { GET, POST } from "./route";

const body = { title: "Foundation", date_label: "October", status: "Active", sort_order: 0 };
const params = { params: Promise.resolve({ projectId: "project/1" }) };
const request = (payload: unknown = body) => new Request("http://localhost/api/projects/project%2F1/milestones", {
  method: "POST", body: JSON.stringify(payload), headers: { "content-type": "application/json" },
});

describe("milestone BFF contract", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.access.mockResolvedValue({ ok: true, data: { ...EMPTY_PROJECT_ACCESS, permissions: [PERMISSIONS.projectView, PERMISSIONS.milestoneEdit] } });
    mocks.read.mockResolvedValue({ ok: true, data: [] });
    mocks.write.mockResolvedValue({ ok: true, status: 201, data: { id: "m1", ...body } });
  });

  it("reads through the nested backend route", async () => {
    expect((await GET(request(), params)).status).toBe(200);
    expect(mocks.read).toHaveBeenCalledWith("/api/v1/projects/project%2F1/milestones");
  });

  it("writes with milestone permission and strips caller project/tenant fields", async () => {
    expect((await POST(request({ ...body, project_id: "foreign", organization_id: "foreign" }), params)).status).toBe(201);
    expect(mocks.write).toHaveBeenCalledWith("/api/v1/projects/project%2F1/milestones", expect.objectContaining({ method: "POST", body }));
  });

  it.each([{ permissions: [] }, { permissions: [PERMISSIONS.projectEdit] }])("denies a caller without milestone:edit (%j)", async ({ permissions }) => {
    mocks.access.mockResolvedValue({ ok: true, data: { ...EMPTY_PROJECT_ACCESS, permissions } });
    expect((await POST(request(), params)).status).toBe(403);
    expect(mocks.write).not.toHaveBeenCalled();
  });

  it.each([
    ["unauthenticated", 401, 401], ["forbidden", 403, 403], ["not-found", 404, 403], ["unavailable", 503, 503],
  ])("rejects %s access without forwarding", async (failure, status, expected) => {
    mocks.access.mockResolvedValue({ ok: false, failure, status });
    expect((await POST(request(), params)).status).toBe(expected);
    expect(mocks.write).not.toHaveBeenCalled();
  });

  it("rejects invalid input before writing", async () => {
    expect((await POST(request({ ...body, sort_order: -1 }), params)).status).toBe(400);
    expect(mocks.write).not.toHaveBeenCalled();
  });

  it("preserves backend denial and never fabricates a successful result", async () => {
    mocks.write.mockResolvedValue({ ok: false, status: 403, failure: "forbidden" });
    expect((await POST(request(), params)).status).toBe(403);
    mocks.read.mockResolvedValue({ ok: false, status: 503, failure: "unavailable" });
    expect((await GET(request(), params)).status).toBe(503);
  });
});
