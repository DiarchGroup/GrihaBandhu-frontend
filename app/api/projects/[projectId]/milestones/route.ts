import { PERMISSIONS } from "@/lib/permissions";
import { milestoneSchema } from "@/lib/server/validation";
import { proxyProjectRead, proxyProjectWrite } from "../_proxy";

type Params = { params: Promise<{ projectId: string }> };

// The backend keys milestones under /milestones (organization-scoped) rather
// than under the project, so the project id comes from this route's path —
// never from the request body.
export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectRead(
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/milestones/project/${encodeURIComponent(projectId)}`
  );
}

export async function POST(request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.projectEdit,
    "/api/v1/milestones",
    milestoneSchema.transform((body) => ({ ...body, project_id: projectId }))
  );
}
