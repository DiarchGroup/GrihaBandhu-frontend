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

  it("shows the welcome page after successful authentication for a new user without an organization", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue({
      id: "user-1",
      name: "Ranjan Ojha",
      email: "ranjan@example.com",
      phone: null,
      project_id: "",
      // No organizationId means new user
    });

    await PostLoginPage();

    expect(mocks.redirect).toHaveBeenCalledOnce();
    expect(mocks.redirect).toHaveBeenCalledWith("/welcome");
  });

  it("shows the dashboard after successful authentication for a user with an organization", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue({
      id: "user-1",
      name: "Ranjan Ojha",
      email: "ranjan@example.com",
      phone: null,
      project_id: "",
      organizationId: "org-1", // Has organization means existing user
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
