// Permission strings from GET /api/v1/projects/:projectId/me. These are the
// single source of truth for UI gating — never a role name. The backend owns
// role→permission mapping, so a new role needs no frontend change.
export const PERMISSIONS = {
  projectView: "project:view",
  projectEdit: "project:edit",
  dashboardView: "dashboard:view",
  cameraView: "camera:view",
  boqView: "boq:view",
  // Gates the client's approve / request-changes actions on an estimate.
  estimateApprove: "estimate:approve",
  drawingView: "drawing:view",
  drawingUploadRevision: "drawing:upload_revision",
  paymentView: "payment:view",
  // Site-supervisor set: log progress, tick milestones, draft a BOQ estimate.
  boqCreateEstimate: "boq:create_estimate",
  milestoneEdit: "milestone:edit",
  logCreate: "log:create",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// The caller's effective access on one project, as returned by /projects/:id/me.
export type ProjectAccess = {
  identity: {
    platformAdmin: boolean;
    organizationId: string | null;
    orgRoles: string[];
  };
  // Project role names are for display only (e.g. a "Your role" chip). Gating
  // reads `permissions`.
  project: { roles: Array<{ id: string; name: string }> };
  permissions: string[];
};

export const EMPTY_PROJECT_ACCESS: ProjectAccess = {
  identity: { platformAdmin: false, organizationId: null, orgRoles: [] },
  project: { roles: [] },
  permissions: [],
};

function str(value: unknown): string | null {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number") return String(value);
  return null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(str).filter((v): v is string => v !== null);
}

// Backend responses are untrusted: coerce to the shape above and drop anything
// unrecognized rather than letting a malformed payload reach the gates.
export function toProjectAccess(raw: unknown): ProjectAccess {
  const root: any = (raw as any)?.data ?? raw;
  if (!root || typeof root !== "object") return EMPTY_PROJECT_ACCESS;

  const identity = root.identity ?? {};
  const rawRoles = root.project?.roles ?? root.projectRoles;

  return {
    identity: {
      platformAdmin:
        identity.platformAdmin === true || identity.platform_admin === true,
      organizationId: str(identity.organizationId ?? identity.organization_id),
      orgRoles: toStringArray(identity.orgRoles ?? identity.org_roles),
    },
    project: {
      roles: (Array.isArray(rawRoles) ? rawRoles : [])
        .map((r: any) => {
          const name = str(r?.name ?? r?.role ?? r);
          if (!name) return null;
          return { id: str(r?.id) ?? name, name };
        })
        .filter((r): r is { id: string; name: string } => r !== null),
    },
    permissions: toStringArray(root.permissions),
  };
}

export function hasPermission(
  access: Pick<ProjectAccess, "permissions"> | null | undefined,
  permission: Permission | string
): boolean {
  return access?.permissions?.includes(permission) === true;
}

// True when the caller holds every listed permission. No permissions required
// (empty list) is trivially allowed — used by the AI-planner surfaces.
export function hasAllPermissions(
  access: Pick<ProjectAccess, "permissions"> | null | undefined,
  permissions: ReadonlyArray<Permission | string>
): boolean {
  return permissions.every((p) => hasPermission(access, p));
}

export function hasAnyPermission(
  access: Pick<ProjectAccess, "permissions"> | null | undefined,
  permissions: ReadonlyArray<Permission | string>
): boolean {
  return permissions.some((p) => hasPermission(access, p));
}

// Project role names, for display next to the user. Not used for gating.
export function projectRoleLabels(access: ProjectAccess | null | undefined): string[] {
  return access?.project?.roles?.map((r) => r.name) ?? [];
}
