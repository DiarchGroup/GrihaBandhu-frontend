// Permission strings from GET /api/v1/projects/:projectId/me. These are the
// single source of truth for UI gating — never a role name. The backend owns
// role→permission mapping, so a new role needs no frontend change.
export const PERMISSIONS = {
  projectView: "project:view",
  projectEdit: "project:edit",
  projectDelete: "project:delete",
  userManage: "user:manage",
  dashboardView: "dashboard:view",
  cameraView: "camera:view",
  boqView: "boq:view",
  boqCreateEstimate: "boq:create_estimate",
  estimateGenerate: "estimate:generate",
  // Gates the client's approve / request-changes actions on an estimate.
  estimateApprove: "estimate:approve",
  drawingView: "drawing:view",
  drawingRequestRevision: "drawing:request_revision",
  drawingReviewRevision: "drawing:review_revision",
  drawingUploadRevision: "drawing:upload_revision",
  paymentView: "payment:view",
  paymentTriggerRequest: "payment:trigger_request",
  paymentMarkPaid: "payment:mark_paid",
  paymentMilestoneManage: "payment_milestone:manage",
  // Site-supervisor set: log progress and tick milestones.
  milestoneEdit: "milestone:edit",
  logCreate: "log:create",
  // Engineer/consultant sign-off, paired with estimateApprove above.
  documentApprove: "document:approve",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// Standard portal permissions granted to a customer on their active project
export const CUSTOMER_PORTAL_PERMISSIONS: ReadonlyArray<string> = [
  PERMISSIONS.projectView,
  PERMISSIONS.dashboardView,
  PERMISSIONS.drawingView,
  PERMISSIONS.drawingRequestRevision,
  PERMISSIONS.boqView,
  PERMISSIONS.boqCreateEstimate,
  PERMISSIONS.estimateGenerate,
  PERMISSIONS.estimateApprove,
  PERMISSIONS.cameraView,
  PERMISSIONS.paymentView,
  PERMISSIONS.documentApprove,
];

// Human labels for the permission list on the profile page, grouped by the area
// each one governs. Every value in PERMISSIONS appears exactly once — a new
// permission needs a row here to show up.
export const PERMISSION_GROUPS: ReadonlyArray<{
  area: string;
  items: ReadonlyArray<{ permission: Permission; label: string }>;
}> = [
  {
    area: "Project",
    items: [
      { permission: PERMISSIONS.projectView, label: "View project" },
      { permission: PERMISSIONS.projectEdit, label: "Edit project" },
      { permission: PERMISSIONS.projectDelete, label: "Delete project" },
      { permission: PERMISSIONS.userManage, label: "Manage project team" },
      { permission: PERMISSIONS.dashboardView, label: "View dashboard" },
    ],
  },
  {
    area: "Drawings",
    items: [
      { permission: PERMISSIONS.drawingView, label: "View drawings" },
      { permission: PERMISSIONS.drawingRequestRevision, label: "Request design revisions" },
      { permission: PERMISSIONS.drawingReviewRevision, label: "Review design requests" },
      { permission: PERMISSIONS.drawingUploadRevision, label: "Upload revisions" },
    ],
  },
  {
    area: "BOQ & estimates",
    items: [
      { permission: PERMISSIONS.boqView, label: "View BOQ" },
      { permission: PERMISSIONS.boqCreateEstimate, label: "Create estimates" },
      { permission: PERMISSIONS.estimateGenerate, label: "Generate estimates" },
      { permission: PERMISSIONS.estimateApprove, label: "Approve estimates" },
    ],
  },
  {
    area: "Site & progress",
    items: [
      { permission: PERMISSIONS.cameraView, label: "View site camera" },
      { permission: PERMISSIONS.milestoneEdit, label: "Update milestones" },
      { permission: PERMISSIONS.logCreate, label: "Add site logs" },
    ],
  },
  {
    area: "Documents & payments",
    items: [
      { permission: PERMISSIONS.documentApprove, label: "Approve documents" },
      { permission: PERMISSIONS.paymentView, label: "View payments" },
      { permission: PERMISSIONS.paymentTriggerRequest, label: "Trigger payment request" },
      { permission: PERMISSIONS.paymentMarkPaid, label: "Mark payment paid" },
      { permission: PERMISSIONS.paymentMilestoneManage, label: "Manage payment milestones" },
    ],
  },
];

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

// Admins are not project members, so /projects/:id/me returns nothing for them
// — their authority is org-wide (or platform-wide). This grants every permission
// so the profile renders the same grid as any other role rather than a special
// case. UI gating still reads real per-project access everywhere else.
export function fullAccess(scope: { platformAdmin?: boolean; organizationId?: string | null } = {}): ProjectAccess {
  return {
    identity: {
      platformAdmin: scope.platformAdmin === true,
      organizationId: scope.organizationId ?? null,
      orgRoles: [],
    },
    project: { roles: [] },
    permissions: Object.values(PERMISSIONS),
  };
}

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
