import { PERMISSIONS } from "@/lib/permissions";
import { updateEstimateItemSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../../../_proxy";

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ projectId: string; estimateId: string; lineId: string }>;
  },
) {
  const { projectId, estimateId, lineId } = await context.params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.boqCreateEstimate,
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/items/${encodeURIComponent(lineId)}`,
    updateEstimateItemSchema,
    { method: "PATCH" },
  );
}
