import { PERMISSIONS } from "@/lib/permissions";
import { milestoneSchema } from "@/lib/server/validation";
import { proxyProjectRead, proxyProjectWrite } from "../_proxy";

type Params = { params: Promise<{ projectId: string }> };

// Project scope belongs in the path; the strict backend DTO excludes project_id.
export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectRead(
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/milestones`
  );
}

export async function POST(request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.milestoneEdit,
    `/api/v1/projects/${encodeURIComponent(projectId)}/milestones`,
    milestoneSchema
  );
}
