import type { DirectoryUser, Project, ProjectMember } from "@/lib/projects";
import { roleLabel } from "@/lib/project-roles";
import { toCamelCase } from "@/lib/utils";

// One row of the Teams table: an organization member, from
// GET /organizations/me/members. Project/role columns are gone — that endpoint
// describes people, not assignments.
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  phone: string;
  // Org-level role label. "—" when the endpoint sends none.
  role: string;
};

export function toTeamMember(u: DirectoryUser): TeamMember {
  return {
    id: u.id,
    // Falls back to the id: without a name there's no other identity to show.
    name: u.name?.trim() || u.email?.trim() || u.id,
    email: u.email?.trim() || "—",
    phone: u.phone?.trim() || "—",
    // Prefer the backend's own name; fall back to labelling the id.
    role: u.roleName?.trim() || (u.roleId ? roleLabel(u.roleId) : "—"),
  };
}

// One project role assignment, for the per-project team pages. Distinct from
// TeamMember: those rows are people, these are assignments and carry the
// project's own columns.
export type ProjectTeamMember = {
  id: string;
  projectId: string;
  projectName: string;
  customerName: string;
  manager: string;
  role: string;
  progress: number;
  email: string;
  phone: string;
  location: string;
};

// Client/homeowner first — they're who the project is for. Matched on role id or
// name, since that role isn't among the assignable ids. Everyone else keeps the
// API's order, which reflects assignment order.
export function sortProjectTeam(rows: ProjectTeamMember[]): ProjectTeamMember[] {
  const isClient = (m: ProjectTeamMember) => /client|homeowner/i.test(m.role);
  return [...rows.filter(isClient), ...rows.filter((m) => !isClient(m))];
}

export function toProjectTeamMember(p: Project, m: ProjectMember): ProjectTeamMember {
  return {
    // userId is unique within a project, so this keys the row.
    id: `${p.id}-${m.userId}`,
    projectId: p.id,
    projectName: toCamelCase(p.name),
    customerName: toCamelCase(p.customerName) || "—",
    manager: toCamelCase(m.name) || m.userId,
    role: m.roleName?.trim() || roleLabel(m.roleId),
    progress: p.progressPercent ?? 0,
    email: m.email?.trim() || "—",
    phone: m.phone?.trim() || "—",
    location: toCamelCase(p.location) || "—",
  };
}

// Header counts, from two requests only: projects and managers off GET
// /projects (which carries project_manager_user_id), roles off GET /roles.
// Deliberately no projects-with-members count — that needs every project's
// assignments, and 1 request per project isn't worth one stat card.
export type TeamRollup = {
  projects: number;
  members: number;
  managers: number;
  roles: number;
};

export const EMPTY_ROLLUP: TeamRollup = { projects: 0, members: 0, managers: 0, roles: 0 };
