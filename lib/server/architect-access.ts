import { cache } from "react";
import { isArchitectDesignerAccess } from "@/lib/roles";
import { fetchProjectAccess } from "./project-access";
import { resolveProjectId } from "./current-project";

// An architect is "member" at the org level, so only the project role separates
// them from a customer. Cached per request: the layout and the page both ask.
export const isArchitectDesigner = cache(async function isArchitectDesigner(): Promise<boolean> {
  const projectId = await resolveProjectId();
  if (!projectId) return false;
  const access = await fetchProjectAccess(projectId);
  return access.ok && isArchitectDesignerAccess(access.data);
});
