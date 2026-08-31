import { PERMISSIONS } from "@/lib/permissions";
import { recalculateEstimateSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../../_proxy";

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string; estimateId: string }> },
) {
  const { projectId, estimateId } = await context.params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.boqCreateEstimate,
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/recalculate`,
    recalculateEstimateSchema,
  );
}
