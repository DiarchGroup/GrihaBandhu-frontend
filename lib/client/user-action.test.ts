import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { userActionTracker, resolveModuleAndCategory } from "./user-action";

describe("resolveModuleAndCategory", () => {
  it("resolves projects routes correctly", () => {
    expect(resolveModuleAndCategory("/orgadmin-projects")).toEqual({
      moduleName: "projects",
      eventCategory: "navigation",
    });
    expect(resolveModuleAndCategory("/pm-projects")).toEqual({
      moduleName: "projects",
      eventCategory: "navigation",
    });
  });

  it("resolves payments routes correctly", () => {
    expect(resolveModuleAndCategory("/orgadmin-payments")).toEqual({
      moduleName: "payments",
      eventCategory: "navigation",
    });
    expect(resolveModuleAndCategory("/finance-payments")).toEqual({
      moduleName: "payments",
      eventCategory: "navigation",
    });
  });

  it("resolves documents and materials routes correctly", () => {
    expect(resolveModuleAndCategory("/orgadmin-documents")).toEqual({
      moduleName: "documents",
      eventCategory: "navigation",
    });
    expect(resolveModuleAndCategory("/orgadmin-materials")).toEqual({
      moduleName: "materials",
      eventCategory: "navigation",
    });
  });

  it("resolves specialized client tools", () => {
    expect(resolveModuleAndCategory("/ai-planner")).toEqual({
      moduleName: "ai-planner",
      eventCategory: "ai_tool",
    });
    expect(resolveModuleAndCategory("/boq")).toEqual({
      moduleName: "boq",
      eventCategory: "estimator",
    });
    expect(resolveModuleAndCategory("/live-monitor")).toEqual({
      moduleName: "live-monitor",
      eventCategory: "camera",
    });
  });

  it("resolves dashboard and fallback routes", () => {
    expect(resolveModuleAndCategory("/orgadmin-dashboard")).toEqual({
      moduleName: "dashboard",
      eventCategory: "navigation",
    });
    expect(resolveModuleAndCategory("/custom-feature/view")).toEqual({
      moduleName: "custom-feature",
      eventCategory: "navigation",
    });
  });
});

describe("UserActionTracker", () => {
  beforeEach(() => {
    userActionTracker.reset();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    userActionTracker.reset();
    sessionStorage.clear();
  });

  it("starts a session and saves sessionId in sessionStorage", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ sessionId: "sess_test_123" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const sid = await userActionTracker.startSession({
      pagePath: "/orgadmin-projects",
      moduleName: "projects",
    });

    expect(sid).toBe("sess_test_123");
    expect(sessionStorage.getItem("grihabandhu_user_session_id")).toBe(
      "sess_test_123",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/user-action/sessions/start",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("reuses existing sessionId on subsequent calls without re-fetching start", async () => {
    sessionStorage.setItem("grihabandhu_user_session_id", "sess_existing_456");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const sid = await userActionTracker.startSession({
      pagePath: "/orgadmin-dashboard",
    });

    expect(sid).toBe("sess_existing_456");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deduplicates identical activity events within debounce window", async () => {
    sessionStorage.setItem("grihabandhu_user_session_id", "sess_existing_456");
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    // Call 1
    await userActionTracker.recordActivity({
      eventType: "page_view",
      pagePath: "/orgadmin-payments",
      moduleName: "payments",
    });

    // Call 2 with identical signature immediately
    await userActionTracker.recordActivity({
      eventType: "page_view",
      pagePath: "/orgadmin-payments",
      moduleName: "payments",
    });

    // Should only have called fetch once
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/user-action/sessions/activity",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("clears sessionId and calls /sessions/end on endSession", async () => {
    sessionStorage.setItem("grihabandhu_user_session_id", "sess_to_end_789");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    await userActionTracker.endSession("logout");

    expect(sessionStorage.getItem("grihabandhu_user_session_id")).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/user-action/sessions/end",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          sessionId: "sess_to_end_789",
          reason: "logout",
        }),
      }),
    );
  });
  it.each([
    { ok: false, body: {} },
    { ok: true, body: { tracking: false, sessionId: null } },
    { ok: true, body: {} },
  ])(
    "does not cache an unconfirmed or opted-out session",
    async ({ ok, body }) => {
      const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok, json: async () => body });
      vi.stubGlobal("fetch", fetchMock);
      await expect(userActionTracker.startSession()).resolves.toBeNull();
      expect(sessionStorage.getItem("grihabandhu_user_session_id")).toBeNull();
    },
  );
});
