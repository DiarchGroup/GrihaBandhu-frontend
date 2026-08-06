import { PERMISSIONS } from "@/lib/permissions";
import { proxyProjectRead } from "../../_proxy";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectRead(
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/sessions`
  );
}
