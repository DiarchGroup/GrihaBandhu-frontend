import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

vi.mock("@/lib/server/auth", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));

import PostLoginPage from "./page";

describe("PostLoginPage", () => {
  beforeEach(() => {
    mocks.getAuthenticatedUser.mockReset();
    mocks.redirect.mockReset();
  });

  it("shows the welcome page after successful authentication when skipLandingPage is false or undefined", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue({
      id: "user-1",
      name: "Ranjan Ojha",
      email: "ranjan@example.com",
      phone: null,
      project_id: "",
      skipLandingPage: false,
    });

    await PostLoginPage();

    expect(mocks.redirect).toHaveBeenCalledOnce();
    expect(mocks.redirect).toHaveBeenCalledWith("/welcome");
  });

  it("shows the dashboard directly when user has skipLandingPage === true", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue({
      id: "user-1",
      name: "Ranjan Ojha",
      email: "ranjan@example.com",
      phone: null,
      project_id: "",
      skipLandingPage: true,
    });

    await PostLoginPage();

    expect(mocks.redirect).toHaveBeenCalledOnce();
    expect(mocks.redirect).toHaveBeenCalledWith("/dashboard");
  });

  it("restarts sign-in when no authenticated session is available", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue(null);

    const result = await PostLoginPage();

    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(result).not.toBeNull();
  });
});
