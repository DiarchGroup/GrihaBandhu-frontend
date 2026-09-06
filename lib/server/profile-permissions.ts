import { cache } from "react";
import { resolveProjectId } from "./current-project";
import { loadProjectContext } from "./project-access";
import type { ProjectAccess } from "@/lib/permissions";

// The permission set to show on a profile page. Permissions are per-project, so
// this resolves the caller's current project (first assigned, per
// /projects/mine) and reports its name alongside the set.
//
// Null access means no project resolved or /me refused — the section renders an
// explanation rather than a list of denials.
export const loadProfilePermissions = cache(async function loadProfilePermissions(): Promise<{
  access: ProjectAccess | null;
  projectName?: string;
}> {
  const projectId = await resolveProjectId();
  if (!projectId) return { access: null };

  const result = await loadProjectContext(projectId);
  if (!result.ok) return { access: null };

  const name = result.data.project?.name;
  return {
    access: result.data.access,
    ...(typeof name === "string" && name.trim() !== "" ? { projectName: name.trim() } : {}),
  };
});
