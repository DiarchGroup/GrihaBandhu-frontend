import { describe, expect, it } from "vitest";
import { homeRouteForUser, isPlatformAdminUser } from "./roles";
import { PLATFORM_ADMIN_EMAIL } from "./platform-admin-email";

describe("homeRouteForUser", () => {
  // The platform admin also satisfies isOrgAdminUser, so order matters here.
  it("sends a platform admin to the platform overview", () => {
    expect(homeRouteForUser({ email: "x@y.com", isPlatformAdmin: true })).toBe("/platformadmin-overview");
  });

  it("sends the platform owner's email there too", () => {
    expect(homeRouteForUser({ email: PLATFORM_ADMIN_EMAIL })).toBe("/platformadmin-overview");
  });

  it("keeps an org admin on the admin dashboard", () => {
    expect(homeRouteForUser({ email: "a@acme.com", orgRoles: ["admin"] })).toBe("/orgadmin-dashboard");
  });

  it("keeps a plain member on the portal", () => {
    expect(homeRouteForUser({ email: "m@acme.com", orgRoles: ["member"] })).toBe("/dashboard");
  });

  it("sends an unknown user to the portal", () => {
    expect(homeRouteForUser(null)).toBe("/dashboard");
  });
});

describe("isPlatformAdminUser", () => {
  it("is false for an org admin", () => {
    expect(isPlatformAdminUser({ email: "a@acme.com", orgRoles: ["admin"] })).toBe(false);
  });
});
