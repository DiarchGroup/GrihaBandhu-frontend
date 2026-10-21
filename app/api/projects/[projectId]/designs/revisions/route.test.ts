import { beforeEach, expect, it, vi } from "vitest";
import { EMPTY_PROJECT_ACCESS, PERMISSIONS } from "@/lib/permissions";
const mocks = vi.hoisted(() => ({ access: vi.fn(), write: vi.fn() }));
vi.mock("@/lib/server/project-access", () => ({ fetchProjectAccess: mocks.access, backendWrite: mocks.write }));
import { POST } from "./route";
import { PATCH } from "./[revisionId]/route";
const params = { params: Promise.resolve({ projectId: "project/1", revisionId: "rev/1" }) };
const request = (body: unknown) => new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
const body = { drawingType: "2D floor plan", details: "  Move kitchen wall  " };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({ ok: true, data: { ...EMPTY_PROJECT_ACCESS, permissions: [PERMISSIONS.drawingRequestRevision, PERMISSIONS.drawingUploadRevision] } });
  mocks.write.mockResolvedValue({ ok: true, status: 201, data: { id: "rev1" } });
});
it("lets a homeowner submit without upload authority and strips tenant and status fields", async () => {
  expect((await POST(request({ ...body, organization_id: "foreign", status: "Completed" }), params)).status).toBe(201);
  expect(mocks.write).toHaveBeenCalledWith("/api/v1/projects/project%2F1/designs/revisions", expect.objectContaining({ body: { drawingType: body.drawingType, details: "Move kitchen wall" } }));
});
it("denies homeowner review and unauthorized submission", async () => {
  expect((await PATCH(request({ status: "Completed", expectedStatus: "Submitted", note: "Updated plan" }), params)).status).toBe(403);
  mocks.access.mockResolvedValue({ ok: true, data: EMPTY_PROJECT_ACCESS });
  expect((await POST(request(body), params)).status).toBe(403);
  expect(mocks.write).not.toHaveBeenCalled();
});
it("forwards a staff review with scoped encoded identifiers", async () => {
  mocks.access.mockResolvedValue({ ok: true, data: { ...EMPTY_PROJECT_ACCESS, permissions: [PERMISSIONS.drawingReviewRevision] } });
  const review = { status: "In review", expectedStatus: "Submitted", note: "Checking layout" };
  expect((await PATCH(request(review), params)).status).toBe(201);
  expect(mocks.write).toHaveBeenCalledWith("/api/v1/projects/project%2F1/designs/revisions/rev%2F1", expect.objectContaining({ method: "PATCH", body: review }));
});
it.each([{ ...body, details: "   " }, { ...body, details: "x".repeat(5001) }, { ...body, drawingType: "unrecognized" }])("rejects invalid request input", async input => {
  expect((await POST(request(input), params)).status).toBe(400); expect(mocks.write).not.toHaveBeenCalled();
});
it("preserves exhausted quota and conflict messages", async () => {
  mocks.write.mockResolvedValue({ ok: false, status: 400, failure: "unavailable", message: "All 3 included revision requests have been used." });
  const response = await POST(request(body), params);
  expect(response.status).toBe(400); expect(await response.json()).toEqual({ error: "All 3 included revision requests have been used." });
});
