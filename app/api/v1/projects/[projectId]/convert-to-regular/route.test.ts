import { describe, expect, it, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

import { POST } from "./route";

describe("POST /api/v1/projects/[projectId]/convert-to-regular", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mocks.cookies.mockResolvedValue({
      toString: () => "wos_session=test-cookie-123",
    });
  });

  it("returns 201 Created on successful conversion", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Project converted successfully" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new Request("http://localhost/api/v1/projects/proj-123/convert-to-regular", {
      method: "POST",
    });

    const res = await POST(req, { params: Promise.resolve({ projectId: "proj-123" }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.message).toBe("Project converted successfully");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("returns backend error message when conversion fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Project is already regular" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new Request("http://localhost/api/v1/projects/proj-123/convert-to-regular", {
      method: "POST",
    });

    const res = await POST(req, { params: Promise.resolve({ projectId: "proj-123" }) });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Project is already regular");
  });
});
