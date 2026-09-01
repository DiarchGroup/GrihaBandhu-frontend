import { PERMISSIONS } from "@/lib/permissions";
import { plannerEstimateSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../../_proxy";

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await context.params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.estimateGenerate,
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/from-planner/preview`,
    plannerEstimateSchema,
  );
}
