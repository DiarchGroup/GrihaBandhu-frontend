import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("react", () => ({ cache: (fn: unknown) => fn }));

const getAuthenticatedUser = vi.fn();
vi.mock("./auth", () => ({ getAuthenticatedUser: () => getAuthenticatedUser() }));

const { isPlatformAdmin, PLATFORM_ADMIN_EMAIL } = await import("./platform-admin");

describe("isPlatformAdmin", () => {
  beforeEach(() => getAuthenticatedUser.mockReset());

  // The shape /api/session/sync reports for the platform owner.
  it("is true when the session sets isPlatformAdmin", async () => {
    getAuthenticatedUser.mockResolvedValue({ email: "someone@example.com", isPlatformAdmin: true });
    expect(await isPlatformAdmin()).toBe(true);
  });

  it("falls back to the platform owner's email when the flag is absent", async () => {
    getAuthenticatedUser.mockResolvedValue({ email: PLATFORM_ADMIN_EMAIL });
    expect(await isPlatformAdmin()).toBe(true);
  });

  it("ignores case and padding on that email", async () => {
    getAuthenticatedUser.mockResolvedValue({ email: "  INFO@GrihaBandhu.com " });
    expect(await isPlatformAdmin()).toBe(true);
  });

  it("is false for an org admin", async () => {
    getAuthenticatedUser.mockResolvedValue({ email: "admin@acme.com", orgRoles: ["admin"] });
    expect(await isPlatformAdmin()).toBe(false);
  });

  it("is false when the flag is explicitly false", async () => {
    getAuthenticatedUser.mockResolvedValue({ email: "pm@acme.com", isPlatformAdmin: false });
    expect(await isPlatformAdmin()).toBe(false);
  });

  it("is false with no session", async () => {
    getAuthenticatedUser.mockResolvedValue(null);
    expect(await isPlatformAdmin()).toBe(false);
  });
});
