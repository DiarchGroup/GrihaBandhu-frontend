import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: mocks.fetch }));
import {
  applicationReceiptSchema,
  canDecideProposal,
  consultationPageSchema,
  dateTimeInput,
  displayDate,
  isoDate,
  pagePath,
  projectWorkflowPath,
  workflowRequest,
} from "./api";

beforeEach(() => vi.resetAllMocks());
describe("persisted workflow boundaries", () => {
  it("requires both the current homeowner role and decision permission", () => {
    const access = {
      permissions: ["estimate:approve"],
      project: { roles: [{ id: "role_client_homeowner" }] },
    };
    expect(canDecideProposal(access)).toBe(true);
    expect(canDecideProposal({ ...access, permissions: [] })).toBe(false);
    expect(
      canDecideProposal({
        ...access,
        project: { roles: [{ id: "role_architect_designer" }] },
      }),
    ).toBe(false);
    expect(canDecideProposal({ ...access, project: { roles: [] } })).toBe(
      false,
    );
  });
  it("rejects incomplete receipt or page payloads instead of confirming capture or empty records", async () => {
    mocks.fetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "raw-record",
          name: "Unexpected personal response",
        }),
      ),
    );
    await expect(
      workflowRequest("franchise/applications", applicationReceiptSchema, {}),
    ).rejects.toThrow("incomplete");
    mocks.fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ items: [], nextCursor: 7 })),
    );
    await expect(
      workflowRequest(
        "projects/p/workflows/consultations",
        consultationPageSchema,
      ),
    ).rejects.toThrow("incomplete");
  });
  it("preserves conflict feedback and serializes only the supplied scoped action", async () => {
    mocks.fetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ message: "This record changed. Refresh first." }),
        { status: 409 },
      ),
    );
    await expect(
      workflowRequest(
        "projects/p/workflows/consultations/c",
        applicationReceiptSchema,
        { expectedRevision: 3 },
        "PATCH",
      ),
    ).rejects.toThrow("record changed");
    expect(mocks.fetch).toHaveBeenCalledWith(
      "/api/v1/projects/p/workflows/consultations/c",
      expect.objectContaining({
        method: "PATCH",
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ expectedRevision: 3 }),
      }),
    );
  });
  it("encodes opaque identifiers and makes UTC input conversion explicit", () => {
    expect(projectWorkflowPath("p/other", "consultations")).toBe(
      "projects/p%2Fother/workflows/consultations",
    );
    expect(pagePath("franchise/reviews", "cursor?&")).toBe(
      "franchise/reviews?cursor=cursor%3F%26",
    );
    expect(isoDate("2026-11-01T12:30")).toBe("2026-11-01T12:30:00.000Z");
    expect(dateTimeInput("2026-11-01T12:30:00.000Z")).toBe("2026-11-01T12:30");
    expect(() => isoDate("")).toThrow("valid date");
    expect(displayDate("not-a-date")).toBe("Not recorded");
  });
});
