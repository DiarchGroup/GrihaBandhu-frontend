import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({ toString: () => "wos_session=abc" }),
}));

vi.mock("react", () => ({ cache: (fn: unknown) => fn }));

const { resolveProjectId } = await import("./current-project");

function jsonResponse(status: number, body: unknown = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: { getSetCookie: () => [], get: () => null },
  } as unknown as Response;
}

const fetchMock = vi.fn();
const REAL_ID = "project_courtyard_residence";

// Verbatim row from GET /api/v1/projects/mine.
const MINE_ROW = {
  id: REAL_ID,
  organization_id: "org_01KY9P147NWH74GBS6DYB5JDYV",
  customer_name: "Saumya Singh",
  project_name: "The Courtyard Residence",
  location: "Bailey Road, Patna, Bihar",
  progress_percent: 18,
  days_on_site: 32,
  days_remaining: 328,
  amount_paid_inr: 850000,
  total_budget_inr: 24000000,
  last_updated_at: "2026-08-03 13:57:51.017991+05:30",
  alert_text: "Excavation completed. RCC footing work is in progress.",
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("resolveProjectId", () => {
  it("prefers an explicit ?project=", async () => {
    expect(await resolveProjectId({ project: REAL_ID })).toBe(REAL_ID);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("takes the first array entry from ?project=", async () => {
    expect(await resolveProjectId({ project: [REAL_ID, "other"] })).toBe(REAL_ID);
  });

  it("ignores a blank ?project= and falls back to the assigned list", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [MINE_ROW]));
    expect(await resolveProjectId({ project: "   " })).toBe(REAL_ID);
  });

  // The original bug: /auth/me carries no project, so a hardcoded placeholder id
  // reached GET /projects/:id and 404'd as "no access to this project".
  it("resolves the real project from /projects/mine, never a placeholder", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [MINE_ROW]));

    const id = await resolveProjectId();
    expect(id).toBe(REAL_ID);
    expect(id).not.toBe("GRB-2026-0412");
  });

  // Customers are not entitled to the org-wide list; /mine is the assigned set.
  it("calls /projects/mine, not the organization-wide /projects", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [MINE_ROW]));
    await resolveProjectId();

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/api/v1/projects/mine");
  });

  it("forwards the session cookie", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [MINE_ROW]));
    await resolveProjectId();
    expect(fetchMock.mock.calls[0][1].headers.cookie).toContain("wos_session=");
  });

  it("takes the first row when the caller has several projects", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, [MINE_ROW, { ...MINE_ROW, id: "project_second" }])
    );
    expect(await resolveProjectId()).toBe(REAL_ID);
  });

  it("skips rows with no usable id", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [{ project_name: "no id" }, { id: "" }, MINE_ROW]));
    expect(await resolveProjectId()).toBe(REAL_ID);
  });

  it("returns empty when the caller is assigned no projects", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    expect(await resolveProjectId()).toBe("");
  });

  it.each([401, 403, 404, 500])(
    "returns empty on %i rather than guessing an id",
    async (status) => {
      fetchMock.mockResolvedValue(jsonResponse(status));
      expect(await resolveProjectId()).toBe("");
    }
  );
});
