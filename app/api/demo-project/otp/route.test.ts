import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ backendWrite: vi.fn() }));

vi.mock("@/lib/server/project-access", () => ({
  backendWrite: mocks.backendWrite,
}));

import { POST as sendOtp } from "./route";
import { POST as verifyOtp } from "./verify/route";

describe("demo project OTP proxy", () => {
  beforeEach(() => mocks.backendWrite.mockReset());

  it("requires complete project details before sending an OTP", async () => {
    const response = await sendOtp(new Request("http://localhost/api/demo-project/otp", {
      method: "POST",
      body: JSON.stringify({ phone: "+919876543210", projectName: "", location: "Pune" }),
    }));

    expect(response.status).toBe(400);
    expect(mocks.backendWrite).not.toHaveBeenCalled();
  });

  it("proxies valid send and verify requests to the backend", async () => {
    mocks.backendWrite.mockResolvedValue({ ok: true, status: 201, data: { projectId: "p1" } });

    const sendResponse = await sendOtp(new Request("http://localhost/api/demo-project/otp", {
      method: "POST",
      body: JSON.stringify({
        phone: "+919876543210",
        projectName: "My Demo Home",
        location: "Pune",
      }),
    }));
    const verifyResponse = await verifyOtp(new Request("http://localhost/api/demo-project/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "+919876543210", code: "123456" }),
    }));

    expect(sendResponse.status).toBe(201);
    expect(verifyResponse.status).toBe(201);
    expect(mocks.backendWrite).toHaveBeenNthCalledWith(1, "/api/v1/projects/demo/otp", {
      method: "POST",
      body: { phone: "+919876543210", projectName: "My Demo Home", location: "Pune" },
    });
    expect(mocks.backendWrite).toHaveBeenNthCalledWith(2, "/api/v1/projects/demo/otp/verify", {
      method: "POST",
      body: { phone: "+919876543210", code: "123456" },
    });
  });
});
