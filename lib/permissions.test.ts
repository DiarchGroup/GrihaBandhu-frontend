import { describe, expect, it } from "vitest";
import {
  EMPTY_PROJECT_ACCESS,
  PERMISSIONS,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  projectRoleLabels,
  toProjectAccess,
} from "./permissions";

const RAW = {
  identity: {
    platformAdmin: false,
    organizationId: "org_01KWMVQ4H1WXDWM1VHKF938QM7",
    orgRoles: ["member"],
  },
  project: { roles: [{ id: "role_1", name: "Project Owner" }] },
  permissions: ["project:view", "dashboard:view", "boq:view"],
};

describe("toProjectAccess", () => {
  it("parses the documented /projects/:id/me shape", () => {
    const access = toProjectAccess(RAW);
    expect(access.identity.organizationId).toBe("org_01KWMVQ4H1WXDWM1VHKF938QM7");
    expect(access.identity.orgRoles).toEqual(["member"]);
    expect(access.project.roles).toEqual([{ id: "role_1", name: "Project Owner" }]);
    expect(access.permissions).toEqual(["project:view", "dashboard:view", "boq:view"]);
  });

  it("unwraps a { data } envelope", () => {
    expect(toProjectAccess({ data: RAW }).permissions).toContain("boq:view");
  });

  it("fails closed on malformed or empty payloads", () => {
    for (const bad of [null, undefined, "nope", 42, {}, { permissions: "boq:view" }]) {
      expect(toProjectAccess(bad).permissions).toEqual([]);
    }
  });

  it("drops non-string permission entries instead of trusting them", () => {
    const access = toProjectAccess({ permissions: ["boq:view", null, 7, "", "  "] });
    expect(access.permissions).toEqual(["boq:view", "7"]);
  });

  it("reads platformAdmin from either casing", () => {
    expect(toProjectAccess({ identity: { platformAdmin: true } }).identity.platformAdmin).toBe(true);
    expect(toProjectAccess({ identity: { platform_admin: true } }).identity.platformAdmin).toBe(true);
    expect(toProjectAccess({ identity: {} }).identity.platformAdmin).toBe(false);
  });

  it("keeps a role whose entry is a bare string", () => {
    expect(toProjectAccess({ project: { roles: ["Contractor"] } }).project.roles).toEqual([
      { id: "Contractor", name: "Contractor" },
    ]);
  });
});

describe("hasPermission", () => {
  const access = toProjectAccess(RAW);

  it("grants only what the array lists", () => {
    expect(hasPermission(access, PERMISSIONS.boqView)).toBe(true);
    expect(hasPermission(access, PERMISSIONS.dashboardView)).toBe(true);
    expect(hasPermission(access, PERMISSIONS.paymentView)).toBe(false);
    expect(hasPermission(access, PERMISSIONS.projectEdit)).toBe(false);
    expect(hasPermission(access, PERMISSIONS.cameraView)).toBe(false);
  });

  it("denies for null/empty access", () => {
    expect(hasPermission(null, PERMISSIONS.boqView)).toBe(false);
    expect(hasPermission(undefined, PERMISSIONS.boqView)).toBe(false);
    expect(hasPermission(EMPTY_PROJECT_ACCESS, PERMISSIONS.boqView)).toBe(false);
  });

  it("does not infer permissions from a role name", () => {
    // "Project Owner" sounds all-powerful; the permission array still rules.
    const owner = toProjectAccess({
      project: { roles: [{ id: "r", name: "Project Owner" }] },
      permissions: ["project:view"],
    });
    expect(hasPermission(owner, PERMISSIONS.projectEdit)).toBe(false);
    expect(hasPermission(owner, "payment:trigger_request")).toBe(false);
  });

  it("does not grant anything extra to a platform admin without permissions", () => {
    const admin = toProjectAccess({ identity: { platformAdmin: true }, permissions: [] });
    expect(hasPermission(admin, PERMISSIONS.dashboardView)).toBe(false);
  });
});

describe("hasAllPermissions / hasAnyPermission", () => {
  const access = toProjectAccess(RAW);

  it("requires every permission for canAll", () => {
    expect(hasAllPermissions(access, ["project:view", "boq:view"])).toBe(true);
    expect(hasAllPermissions(access, ["project:view", "payment:view"])).toBe(false);
  });

  it("treats an empty requirement list as allowed", () => {
    expect(hasAllPermissions(access, [])).toBe(true);
    expect(hasAllPermissions(EMPTY_PROJECT_ACCESS, [])).toBe(true);
  });

  it("needs just one match for canAny", () => {
    expect(hasAnyPermission(access, ["payment:view", "boq:view"])).toBe(true);
    expect(hasAnyPermission(access, ["payment:view", "camera:view"])).toBe(false);
    expect(hasAnyPermission(access, [])).toBe(false);
  });
});

describe("projectRoleLabels", () => {
  it("returns role names for display", () => {
    expect(projectRoleLabels(toProjectAccess(RAW))).toEqual(["Project Owner"]);
  });

  it("is empty when unknown", () => {
    expect(projectRoleLabels(null)).toEqual([]);
    expect(projectRoleLabels(EMPTY_PROJECT_ACCESS)).toEqual([]);
  });
});
