import { cache } from "react";
import { isEngineerConsultantAccess } from "@/lib/roles";
import { fetchProjectAccess } from "./project-access";
import { resolveProjectId } from "./current-project";

// An engineer is "member" at the org level, so only the project role separates
// them from a customer. Cached per request: the layout and the page both ask.
export const isEngineerConsultant = cache(async function isEngineerConsultant(): Promise<boolean> {
  const projectId = await resolveProjectId();
  if (!projectId) return false;
  const access = await fetchProjectAccess(projectId);
  return access.ok && isEngineerConsultantAccess(access.data);
});
