import { cache } from "react";
import { isSiteSupervisorAccess } from "@/lib/roles";
import { fetchProjectAccess } from "./project-access";
import { resolveProjectId } from "./current-project";

// A supervisor is "member" at the org level, so only the project role separates
// them from a customer. Cached per request: the layout and the page both ask.
export const isSiteSupervisor = cache(async function isSiteSupervisor(): Promise<boolean> {
  const projectId = await resolveProjectId();
  if (!projectId) return false;
  const access = await fetchProjectAccess(projectId);
  return access.ok && isSiteSupervisorAccess(access.data);
});
