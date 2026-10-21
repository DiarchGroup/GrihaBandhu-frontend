import { PERMISSIONS } from "@/lib/permissions";
import { designRevisionSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../_proxy";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.drawingRequestRevision,
    `/api/v1/projects/${encodeURIComponent(projectId)}/designs/revisions`,
    designRevisionSchema
  );
}
