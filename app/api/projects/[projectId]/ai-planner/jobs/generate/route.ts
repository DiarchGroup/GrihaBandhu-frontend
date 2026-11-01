import { plannerPreferencesSchema } from "@/lib/server/validation";
import { PERMISSIONS } from "@/lib/permissions";
import { proxyProjectWrite } from "../../../_proxy";
import { z } from "zod";
export const maxDuration = 15;
export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await context.params;
  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/jobs/generate`,
    plannerPreferencesSchema.extend({ requestKey: z.string().uuid() }),
    { timeoutMs: 10_000 },
  );
}
