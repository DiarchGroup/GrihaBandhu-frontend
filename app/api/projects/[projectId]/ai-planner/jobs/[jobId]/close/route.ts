import { PERMISSIONS } from "@/lib/permissions";
import { proxyProjectWrite } from "../../../../_proxy";
import { z } from "zod";
export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string; jobId: string }> },
) {
  const { projectId, jobId } = await context.params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/jobs/${encodeURIComponent(jobId)}/close`,
    z.object({}),
  );
}
