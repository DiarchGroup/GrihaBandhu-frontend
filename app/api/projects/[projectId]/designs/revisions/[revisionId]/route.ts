import { PERMISSIONS } from "@/lib/permissions";
import { designRevisionReviewSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../../_proxy";

export async function PATCH(request: Request, { params }: { params: Promise<{ projectId: string; revisionId: string }> }) {
  const { projectId, revisionId } = await params;
  return proxyProjectWrite(request, projectId, PERMISSIONS.drawingReviewRevision,
    `/api/v1/projects/${encodeURIComponent(projectId)}/designs/revisions/${encodeURIComponent(revisionId)}`,
    designRevisionReviewSchema, { method: "PATCH" });
}
