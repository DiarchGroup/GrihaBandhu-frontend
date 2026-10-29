import { PERMISSIONS } from "@/lib/permissions";
import { proxyProjectRead } from "../../_proxy";
export async function GET(
  _request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await context.params;
  return proxyProjectRead(
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/jobs`,
  );
}
